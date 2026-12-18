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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapProfile(profile: {
  asset_id: string;
  file_name: string;
  content_type: string;
  file_size: number;
  updated_at: string;
}) {
  return {
    id: profile.asset_id,
    fileName: profile.file_name,
    contentType: profile.content_type,
    fileSize: profile.file_size,
    updatedAt: profile.updated_at,
  };
}

async function removeIfUnreferenced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storagePath: string
) {
  const { data: references, error: referenceError } = await supabase
    .from("draft_attachments")
    .select("id")
    .eq("storage_path", storagePath);
  if (referenceError) {
    return "The company profile was updated, but its previous file could not be checked for existing drafts.";
  }
  if ((references ?? []).length > 0) return null;

  const { error: removeError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .remove([storagePath]);
  return removeError
    ? "The company profile was updated, but its previous unused file could not be removed from storage."
    : null;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save the company profile." }, { status: 401 });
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
    return NextResponse.json({ error: "Send valid company profile details." }, { status: 400 });
  }

  const pathParts = typeof body.storagePath === "string" ? body.storagePath.split("/") : [];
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
    return NextResponse.json({ error: "A valid company profile file is required." }, { status: 400 });
  }

  const { fileName, contentType, fileSize } = body;
  const storagePath = body.storagePath as string;
  if (!isAllowedAttachment(fileName, contentType)) {
    return NextResponse.json({ error: "Attach a PDF, JPG, or PNG company profile." }, { status: 400 });
  }
  if (fileSize < 1 || fileSize > MAX_ATTACHMENT_FILE_SIZE) {
    return NextResponse.json({ error: "The company profile must be 5 MB or smaller." }, { status: 413 });
  }

  const { data: uploadedFile, error: downloadError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .download(storagePath);
  if (downloadError || !uploadedFile) {
    return NextResponse.json({ error: "The uploaded company profile could not be verified in private storage." }, { status: 400 });
  }
  if (uploadedFile.size !== fileSize || !(await hasExpectedAttachmentSignature(uploadedFile, contentType))) {
    return NextResponse.json({ error: "The uploaded profile content does not match its name, size, or type." }, { status: 400 });
  }

  const { data: previousProfile, error: previousError } = await supabase
    .from("campaign_default_attachments")
    .select("storage_path")
    .eq("id", 1)
    .maybeSingle();
  if (previousError) {
    return NextResponse.json({ error: "Company profile storage is not configured. Run supabase/draft-attachments.sql." }, { status: 503 });
  }

  const { data: savedProfile, error: saveError } = await supabase
    .from("campaign_default_attachments")
    .upsert({
      id: 1,
      asset_id: crypto.randomUUID(),
      file_name: safeAttachmentFileName(fileName),
      content_type: contentType,
      file_size: fileSize,
      storage_path: storagePath,
      uploaded_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .select("asset_id, file_name, content_type, file_size, updated_at")
    .single();

  if (saveError || !savedProfile) {
    return NextResponse.json({ error: "Could not save the company profile settings." }, { status: 503 });
  }

  let warning: string | undefined;
  if (previousProfile?.storage_path && previousProfile.storage_path !== storagePath) {
    warning = await removeIfUnreferenced(supabase, previousProfile.storage_path) ?? undefined;
  }

  return NextResponse.json({
    profile: mapProfile(savedProfile),
    ...(warning ? { warning } : {}),
  }, { status: 201 });
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to remove the company profile." }, { status: 401 });
  }

  const { data: profile, error: lookupError } = await supabase
    .from("campaign_default_attachments")
    .select("storage_path")
    .eq("id", 1)
    .maybeSingle();
  if (lookupError) {
    return NextResponse.json({ error: "Company profile storage is not configured. Run supabase/draft-attachments.sql." }, { status: 503 });
  }
  if (!profile) return NextResponse.json({ ok: true });

  const { error: deleteError } = await supabase
    .from("campaign_default_attachments")
    .delete()
    .eq("id", 1);
  if (deleteError) {
    return NextResponse.json({ error: "Could not remove the company profile settings." }, { status: 503 });
  }

  const warning = await removeIfUnreferenced(supabase, profile.storage_path);
  return NextResponse.json({ ok: true, ...(warning ? { warning } : {}) });
}
