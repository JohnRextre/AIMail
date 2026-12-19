import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_DRAFT_ATTACHMENT_SIZE,
  hasExpectedAttachmentSignature,
  isAllowedAttachment,
  safeAttachmentFileName,
} from "@/lib/campaign-defaults";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string | null): value is string {
  return value !== null && UUID_PATTERN.test(value);
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}

export async function GET(request: Request) {
  const { supabase, user } = await getAuthenticatedClient();
  if (!user) {
    return NextResponse.json({ error: "Sign in to preview or download draft attachments." }, { status: 401 });
  }

  const url = new URL(request.url);
  const draftId = url.searchParams.get("draftId");
  const attachmentId = url.searchParams.get("attachmentId");
  const preview = url.searchParams.get("preview") === "true";
  if (!isUuid(draftId) || !isUuid(attachmentId)) {
    return NextResponse.json({ error: "A valid draft and attachment ID are required." }, { status: 400 });
  }

  const { data: attachment, error } = await supabase
    .from("draft_attachments")
    .select("storage_path, file_name, content_type")
    .eq("id", attachmentId)
    .eq("draft_id", draftId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not load the draft attachment." }, { status: 503 });
  }
  if (!attachment) {
    return NextResponse.json({ error: "Draft attachment was not found." }, { status: 404 });
  }
  if (
    preview &&
    !["application/pdf", "image/jpeg", "image/png"].includes(attachment.content_type)
  ) {
    return NextResponse.json({ error: "This attachment type cannot be previewed." }, { status: 415 });
  }

  const { data: signedUrl, error: signingError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .createSignedUrl(
      attachment.storage_path,
      preview ? 300 : 60,
      preview ? {} : { download: attachment.file_name },
    );
  if (signingError || !signedUrl) {
    return NextResponse.json(
      { error: preview ? "Could not create a secure preview link." : "Could not create a secure download link." },
      { status: 503 },
    );
  }

  return NextResponse.redirect(signedUrl.signedUrl, {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedClient();
  if (!user) {
    return NextResponse.json({ error: "Sign in to upload draft attachments." }, { status: 401 });
  }

  let body: {
    draftId?: unknown;
    fileName?: unknown;
    contentType?: unknown;
    fileSize?: unknown;
    storagePath?: unknown;
  };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send valid attachment details." }, { status: 400 });
  }

  if (
    typeof body.draftId !== "string" ||
    !UUID_PATTERN.test(body.draftId) ||
    typeof body.fileName !== "string" ||
    typeof body.contentType !== "string" ||
    typeof body.fileSize !== "number" ||
    !Number.isInteger(body.fileSize) ||
    typeof body.storagePath !== "string" ||
    body.storagePath.split("/").length !== 2 ||
    body.storagePath.split("/")[0] !== body.draftId ||
    !UUID_PATTERN.test(body.storagePath.split("/")[1] ?? "")
  ) {
    return NextResponse.json({ error: "A valid draft and attachment are required." }, { status: 400 });
  }

  const draftId = body.draftId;
  const fileName = body.fileName;
  const contentType = body.contentType;
  const fileSize = body.fileSize;
  const storagePath = body.storagePath;
  if (!isAllowedAttachment(fileName, contentType)) {
    return NextResponse.json({ error: "Attach a PDF, JPG, or PNG file." }, { status: 400 });
  }
  if (fileSize < 1 || fileSize > MAX_ATTACHMENT_FILE_SIZE) {
    return NextResponse.json({ error: "Each attachment must be 5 MB or smaller." }, { status: 413 });
  }

  const { data: draft, error: draftError } = await supabase
    .from("drafts")
    .select("id, status")
    .eq("id", draftId)
    .maybeSingle();

  if (draftError) {
    return NextResponse.json({ error: "Could not verify the draft before uploading." }, { status: 503 });
  }
  if (!draft || draft.status === "Removed") {
    return NextResponse.json({ error: "This draft is not available for attachments." }, { status: 404 });
  }

  const { data: existingAttachment, error: existingError } = await supabase
    .from("draft_attachments")
    .select("id, file_name, content_type, file_size, storage_path, created_at")
    .eq("storage_path", storagePath)
    .eq("draft_id", draftId)
    .maybeSingle();
  if (existingError) {
    return NextResponse.json({ error: "Could not check for an existing attachment record." }, { status: 503 });
  }

  const { data: uploadedFile, error: downloadError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .download(storagePath);
  if (downloadError || !uploadedFile) {
    return NextResponse.json({ error: "The uploaded file could not be verified in private storage." }, { status: 400 });
  }
  if (uploadedFile.size !== fileSize || !(await hasExpectedAttachmentSignature(uploadedFile, contentType))) {
    return NextResponse.json({ error: "The uploaded file content does not match its name, size, or type." }, { status: 400 });
  }

  if (existingAttachment) {
    return NextResponse.json({
      attachment: {
        id: existingAttachment.id,
        fileName: existingAttachment.file_name,
        contentType: existingAttachment.content_type,
        fileSize: existingAttachment.file_size,
        storagePath: existingAttachment.storage_path,
        createdAt: existingAttachment.created_at,
      },
    });
  }

  const { data: existingAttachments, error: listError } = await supabase
    .from("draft_attachments")
    .select("file_size")
    .eq("draft_id", draftId);

  if (listError) {
    return NextResponse.json({ error: "Could not check the draft's attachment limit." }, { status: 503 });
  }

  const currentSize = (existingAttachments ?? []).reduce((total, item) => total + item.file_size, 0);
  if (currentSize + fileSize > MAX_DRAFT_ATTACHMENT_SIZE) {
    return NextResponse.json({ error: "Attachments for this draft cannot exceed 10 MB total." }, { status: 413 });
  }

  const attachmentId = storagePath.split("/")[1];

  const { data: attachment, error: insertError } = await supabase
    .from("draft_attachments")
    .insert({
      id: attachmentId,
      draft_id: draftId,
      file_name: safeAttachmentFileName(fileName),
      content_type: contentType,
      file_size: fileSize,
      storage_path: storagePath,
      uploaded_by: user.id,
    })
    .select("id, file_name, content_type, file_size, storage_path, created_at")
    .single();

  if (insertError || !attachment) {
    if (insertError?.code === "23514") {
      return NextResponse.json({ error: "Attachments for this draft cannot exceed 10 MB total." }, { status: 413 });
    }
    return NextResponse.json(
      { error: "Could not save the draft attachment details." },
      { status: 503 }
    );
  }

  return NextResponse.json({
    attachment: {
      id: attachment.id,
      fileName: attachment.file_name,
      contentType: attachment.content_type,
      fileSize: attachment.file_size,
      storagePath: attachment.storage_path,
      createdAt: attachment.created_at,
    },
  }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { supabase, user } = await getAuthenticatedClient();
  if (!user) {
    return NextResponse.json({ error: "Sign in to remove draft attachments." }, { status: 401 });
  }

  let body: { draftId?: unknown; attachmentId?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send valid attachment details." }, { status: 400 });
  }

  if (
    typeof body.draftId !== "string" ||
    !UUID_PATTERN.test(body.draftId) ||
    typeof body.attachmentId !== "string" ||
    !UUID_PATTERN.test(body.attachmentId)
  ) {
    return NextResponse.json({ error: "A valid draft and attachment ID are required." }, { status: 400 });
  }

  const { data: attachment, error: lookupError } = await supabase
    .from("draft_attachments")
    .select("storage_path, source_type")
    .eq("id", body.attachmentId)
    .eq("draft_id", body.draftId)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: "Could not load the draft attachment." }, { status: 503 });
  }
  if (!attachment) {
    return NextResponse.json({ error: "Draft attachment was not found." }, { status: 404 });
  }

  if (attachment.source_type === "draft") {
    const { error: storageError } = await supabase.storage
      .from(DRAFT_ATTACHMENT_BUCKET)
      .remove([attachment.storage_path]);
    if (storageError) {
      return NextResponse.json({ error: "Could not remove the attachment file from storage." }, { status: 503 });
    }
  }

  const { error: deleteError } = await supabase
    .from("draft_attachments")
    .delete()
    .eq("id", body.attachmentId)
    .eq("draft_id", body.draftId);

  if (deleteError) {
    return NextResponse.json({ error: "The file was removed, but its attachment record could not be deleted." }, { status: 503 });
  }

  if (attachment.source_type === "campaign_default") {
    const [{ data: activeDefault, error: defaultError }, { data: otherReferences, error: referencesError }] =
      await Promise.all([
        supabase.from("campaign_profile_attachments").select("id").eq("storage_path", attachment.storage_path).maybeSingle(),
        supabase.from("draft_attachments").select("id").eq("storage_path", attachment.storage_path),
      ]);
    if (defaultError || referencesError) {
      return NextResponse.json({ ok: true, warning: "The attachment was detached, but storage cleanup could not be checked." });
    }
    if (!activeDefault && (otherReferences ?? []).length === 0) {
      const { error: cleanupError } = await supabase.storage
        .from(DRAFT_ATTACHMENT_BUCKET)
        .remove([attachment.storage_path]);
      if (cleanupError) {
        return NextResponse.json({ ok: true, warning: "The attachment was detached, but its unused file could not be cleaned up." });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
