import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  CAMPAIGN_PROFILE_FOLDER,
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  hasExpectedAttachmentSignature,
  isAllowedAttachment,
  safeAttachmentFileName,
} from "@/lib/campaign-defaults";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PROFILE_COLUMNS =
  "id, file_name, content_type, file_size, created_at, updated_at";

function mapProfile(profile: {
  id: string;
  file_name: string;
  content_type: string;
  file_size: number;
  updated_at: string;
}) {
  return {
    id: profile.id,
    fileName: profile.file_name,
    contentType: profile.content_type,
    fileSize: profile.file_size,
    updatedAt: profile.updated_at,
  };
}

function missingProfileTable(error: { code?: string } | null) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

async function removeIfUnreferenced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storagePath: string
) {
  const { data: references, error } = await supabase
    .from("draft_attachments")
    .select("id")
    .eq("storage_path", storagePath);

  if (error) {
    return "The profile was removed, but existing draft references could not be checked.";
  }
  if ((references ?? []).length > 0) return null;

  const { error: removeError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .remove([storagePath]);
  return removeError
    ? "The profile was removed, but its unused file could not be cleaned up."
    : null;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to preview company profile attachments." },
      { status: 401 }
    );
  }

  const attachmentId = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID_PATTERN.test(attachmentId)) {
    return NextResponse.json(
      { error: "Choose a valid company profile attachment." },
      { status: 400 }
    );
  }

  const { data: profile, error: lookupError } = await supabase
    .from("campaign_profile_attachments")
    .select("file_name, content_type, file_size, storage_path")
    .eq("id", attachmentId)
    .maybeSingle();

  if (missingProfileTable(lookupError)) {
    return NextResponse.json(
      { error: "Run supabase/company-profile-attachments.sql to enable company profile attachments." },
      { status: 503 }
    );
  }
  if (lookupError) {
    return NextResponse.json(
      { error: "Could not load the company profile attachment." },
      { status: 503 }
    );
  }
  if (!profile) {
    return NextResponse.json(
      { error: "That company profile attachment no longer exists." },
      { status: 404 }
    );
  }

  const pathParts = profile.storage_path.split("/");
  if (
    pathParts.length !== 2 ||
    pathParts[0] !== CAMPAIGN_PROFILE_FOLDER ||
    !UUID_PATTERN.test(pathParts[1] ?? "") ||
    !isAllowedAttachment(profile.file_name, profile.content_type) ||
    !Number.isInteger(profile.file_size) ||
    profile.file_size < 1 ||
    profile.file_size > MAX_ATTACHMENT_FILE_SIZE
  ) {
    return NextResponse.json(
      { error: "The company profile attachment is invalid." },
      { status: 503 }
    );
  }

  const { data: file, error: downloadError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .download(profile.storage_path);

  if (
    downloadError ||
    !file ||
    file.size !== profile.file_size ||
    !(await hasExpectedAttachmentSignature(file, profile.content_type))
  ) {
    return NextResponse.json(
      { error: "Could not verify the company profile attachment." },
      { status: 503 }
    );
  }

  const fileName = safeAttachmentFileName(profile.file_name).replace(/["\\]/g, "_");
  return new Response(file, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Content-Length": String(profile.file_size),
      "Content-Type": profile.content_type,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to save company profile attachments." },
      { status: 401 }
    );
  }

  let body: {
    fileName?: unknown;
    contentType?: unknown;
    fileSize?: unknown;
    storagePath?: unknown;
  };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Send valid company profile attachment details." },
      { status: 400 }
    );
  }

  const pathParts =
    typeof body.storagePath === "string" ? body.storagePath.split("/") : [];
  if (
    typeof body.fileName !== "string" ||
    body.fileName.length > 512 ||
    typeof body.contentType !== "string" ||
    typeof body.fileSize !== "number" ||
    !Number.isInteger(body.fileSize) ||
    pathParts.length !== 2 ||
    pathParts[0] !== CAMPAIGN_PROFILE_FOLDER ||
    !UUID_PATTERN.test(pathParts[1] ?? "")
  ) {
    return NextResponse.json(
      { error: "A valid company profile attachment is required." },
      { status: 400 }
    );
  }

  const { fileName, contentType, fileSize } = body;
  const storagePath = body.storagePath as string;
  if (!isAllowedAttachment(fileName, contentType)) {
    return NextResponse.json(
      { error: "Attach a PDF, JPG, or PNG company profile." },
      { status: 400 }
    );
  }
  if (fileSize < 1 || fileSize > MAX_ATTACHMENT_FILE_SIZE) {
    return NextResponse.json(
      { error: "Each company profile attachment must be 5 MB or smaller." },
      { status: 413 }
    );
  }

  const { data: uploadedFile, error: downloadError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .download(storagePath);
  if (downloadError || !uploadedFile) {
    return NextResponse.json(
      { error: "The uploaded company profile could not be verified in private storage." },
      { status: 400 }
    );
  }
  if (
    uploadedFile.size !== fileSize ||
    !(await hasExpectedAttachmentSignature(uploadedFile, contentType))
  ) {
    return NextResponse.json(
      { error: "The uploaded profile content does not match its name, size, or type." },
      { status: 400 }
    );
  }

  const { data: savedProfile, error: saveError } = await supabase
    .from("campaign_profile_attachments")
    .insert({
      file_name: safeAttachmentFileName(fileName),
      content_type: contentType,
      file_size: fileSize,
      storage_path: storagePath,
      uploaded_by: user.id,
    })
    .select(PROFILE_COLUMNS)
    .single();

  if (saveError || !savedProfile) {
    if (missingProfileTable(saveError)) {
      return NextResponse.json(
        { error: "Run supabase/company-profile-attachments.sql to enable multiple company profile attachments." },
        { status: 503 }
      );
    }
    if (saveError?.code === "23514") {
      return NextResponse.json(
        { error: "You can add up to 3 profile files, with a combined maximum of 10 MB." },
        { status: 409 }
      );
    }
    if (saveError?.code === "23505") {
      return NextResponse.json(
        { error: "This company profile file is already attached." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: `Could not save the company profile attachment${saveError?.message ? `: ${saveError.message}` : "."}` },
      { status: 503 }
    );
  }

  return NextResponse.json({ profile: mapProfile(savedProfile) }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to remove company profile attachments." },
      { status: 401 }
    );
  }

  const attachmentId = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID_PATTERN.test(attachmentId)) {
    return NextResponse.json(
      { error: "Choose a valid company profile attachment." },
      { status: 400 }
    );
  }

  const { data: profile, error: lookupError } = await supabase
    .from("campaign_profile_attachments")
    .select("storage_path")
    .eq("id", attachmentId)
    .maybeSingle();

  if (missingProfileTable(lookupError)) {
    return NextResponse.json(
      { error: "Run supabase/company-profile-attachments.sql to enable company profile attachments." },
      { status: 503 }
    );
  }
  if (lookupError) {
    return NextResponse.json(
      { error: "Could not load the company profile attachment." },
      { status: 503 }
    );
  }
  if (!profile) {
    return NextResponse.json(
      { error: "That company profile attachment no longer exists." },
      { status: 404 }
    );
  }

  const { error: deleteError } = await supabase
    .from("campaign_profile_attachments")
    .delete()
    .eq("id", attachmentId);
  if (deleteError) {
    return NextResponse.json(
      { error: "Could not remove the company profile attachment." },
      { status: 503 }
    );
  }

  const warning = await removeIfUnreferenced(supabase, profile.storage_path);
  return NextResponse.json({ ok: true, ...(warning ? { warning } : {}) });
}
