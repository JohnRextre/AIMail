import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const RICH_TEXT_MIGRATION_MESSAGE =
  "Run supabase/draft-rich-text.sql in Supabase to enable saved draft formatting.";
const CAMPAIGN_PROFILE_MIGRATION_MESSAGE =
  "Run supabase/campaign-setup-features.sql, supabase/draft-attachments.sql, supabase/company-profile-attachments.sql, and supabase/company-profile-scopes.sql in Supabase to attach the selected preset's company profile files.";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isMissingRichTextColumn(error: { code?: string } | null) {
  return error?.code === "42703" || error?.code === "PGRST204";
}

function isMissingPresetColumn(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === "42703" || error.code === "PGRST204") &&
    error.message?.includes("campaign_preset_id"));
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to load pending lead drafts." }, { status: 401 });
  }

  let { data, error } = await supabase
    .from("drafts")
    .select("id, name, email, company, context, category, subject, body, body_html")
    .eq("status", "Pending Check")
    .order("created_at", { ascending: false });

  let richTextAvailable = true;
  if (error && isMissingRichTextColumn(error)) {
    richTextAvailable = false;
    const legacyResult = await supabase
      .from("drafts")
      .select("id, name, email, company, context, category, subject, body")
      .eq("status", "Pending Check")
      .order("created_at", { ascending: false });
    if (!legacyResult.error) {
      data = (legacyResult.data ?? []).map((draft) => ({ ...draft, body_html: "" }));
      error = null;
    } else {
      error = legacyResult.error;
    }
  }

  if (error) {
    return NextResponse.json(
      { error: "Could not load pending drafts." },
      { status: 503 }
    );
  }

  const draftIds = (data ?? []).map((draft) => draft.id);
  const { data: attachmentRows, error: attachmentError } = await supabase
    .from("draft_attachments")
    .select("id, draft_id, file_name, content_type, file_size, storage_path, source_type, created_at")
    .in("draft_id", draftIds.length > 0 ? draftIds : ["00000000-0000-0000-0000-000000000000"]);
  const attachmentsByDraft = new Map<string, Array<{
    id: string;
    fileName: string;
    contentType: string;
    fileSize: number;
    storagePath: string;
    createdAt: string;
    sourceType: "draft" | "campaign_default";
  }>>();
  if (!attachmentError) {
    for (const attachment of attachmentRows ?? []) {
      const current = attachmentsByDraft.get(attachment.draft_id) ?? [];
      current.push({ id: attachment.id, fileName: attachment.file_name, contentType: attachment.content_type, fileSize: attachment.file_size, storagePath: attachment.storage_path, createdAt: attachment.created_at, sourceType: attachment.source_type });
      attachmentsByDraft.set(attachment.draft_id, current);
    }
  }

  return NextResponse.json({
    drafts: (data ?? []).map(({ body_html, ...draft }) => ({ ...draft, bodyHtml: body_html ?? "", attachments: attachmentsByDraft.get(draft.id) ?? [] })),
    attachmentsAvailable: !attachmentError,
    richTextAvailable,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to save pending drafts." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return NextResponse.json({ error: "Send valid draft details." }, { status: 400 });
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Send valid draft details." }, { status: 400 });
  }

  const fields = {
    name: { max: 160 },
    email: { max: 254 },
    company: { max: 160 },
    context: { max: 12000 },
    subject: { max: 200 },
    body: { max: 4000 },
  } as const;
  const draft: Record<string, string | null> = {};
  for (const [field, { max }] of Object.entries(fields)) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim() || value.trim().length > max) return NextResponse.json({ error: `Enter a valid ${field} (up to ${max} characters).` }, { status: 400 });
    draft[field] = field === "email" ? value.trim().toLowerCase() : value.trim();
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email ?? "")) return NextResponse.json({ error: "Enter a valid recipient email address." }, { status: 400 });
  const categories = ["Retail & Stores", "Clinics & Services", "Logistics & Operations"];
  if (body.category !== undefined && body.category !== null && !categories.includes(String(body.category))) {
    return NextResponse.json({ error: "Choose a valid draft category." }, { status: 400 });
  }
  if (
    body.bodyHtml !== undefined &&
    (typeof body.bodyHtml !== "string" || body.bodyHtml.length > 20000)
  ) {
    return NextResponse.json({ error: "Draft formatting is too large to save." }, { status: 400 });
  }
  const campaignPresetId =
    typeof body.campaignPresetId === "string" ? body.campaignPresetId : "";
  if (body.campaignPresetId !== undefined && !UUID_PATTERN.test(campaignPresetId)) {
    return NextResponse.json({ error: "Choose a valid personal campaign preset." }, { status: 400 });
  }
  if (campaignPresetId) {
    const { data: preset, error: presetError } = await supabase
      .from("campaign_presets")
      .select("id")
      .eq("id", campaignPresetId)
      .maybeSingle();
    if (presetError) {
      return NextResponse.json({ error: CAMPAIGN_PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (!preset) {
      return NextResponse.json({ error: "That personal campaign preset was not found." }, { status: 404 });
    }
  }

  const draftToInsert = {
    ...draft,
    ...(campaignPresetId ? { campaign_preset_id: campaignPresetId } : {}),
    category: typeof body.category === "string" ? body.category : null,
    status: "Pending Check",
  };
  const richTextResult = await supabase
    .from("drafts")
    .insert({
      ...draftToInsert,
      body_html: typeof body.bodyHtml === "string" ? body.bodyHtml : "",
    })
    .select("id, name, email, company, context, category, subject, body, body_html")
    .single();

  let richTextAvailable = true;
  let data: {
    id: string;
    name: string;
    email: string;
    company: string;
    context: string;
    category: string | null;
    subject: string;
    body: string;
    body_html?: string | null;
  } | null = richTextResult.data;
  let error: { code?: string } | null = richTextResult.error;
  if (error && isMissingRichTextColumn(error)) {
    richTextAvailable = false;
    const legacyResult = await supabase
      .from("drafts")
      .insert(draftToInsert)
      .select("id, name, email, company, context, category, subject, body")
      .single();
    data = legacyResult.data
      ? { ...legacyResult.data, body_html: "" }
      : null;
    error = legacyResult.error;
  }

  if (error?.code === "23505") {
    return NextResponse.json(
      { error: "A draft for this email already exists. Review Pending Check before adding it again." },
      { status: 409 }
    );
  }
  if (isMissingPresetColumn(error)) {
    return NextResponse.json({ error: CAMPAIGN_PROFILE_MIGRATION_MESSAGE }, { status: 503 });
  }
  if (error || !data) {
    return NextResponse.json({ error: "Could not save the draft to Pending Check." }, { status: 503 });
  }

  const { data: attachmentRows, error: attachmentError } = await supabase
    .from("draft_attachments")
    .select("id, file_name, content_type, file_size, storage_path, source_type, created_at")
    .eq("draft_id", data.id);
  const { body_html: bodyHtml, ...savedDraft } = data;

  return NextResponse.json({
    draft: {
      ...savedDraft,
      bodyHtml: bodyHtml ?? "",
      attachments: (attachmentRows ?? []).map((attachment) => ({
        id: attachment.id,
        fileName: attachment.file_name,
        contentType: attachment.content_type,
        fileSize: attachment.file_size,
        storagePath: attachment.storage_path,
        sourceType: attachment.source_type,
        createdAt: attachment.created_at,
      })),
    },
    attachmentsAvailable: !attachmentError,
    richTextAvailable,
  }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to update lead drafts." }, { status: 401 });
  }

  let body: { id?: unknown; status?: unknown; subject?: unknown; body?: unknown; bodyHtml?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send valid draft updates." }, { status: 400 });
  }

  if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) {
    return NextResponse.json({ error: "A valid draft ID is required." }, { status: 400 });
  }

  const updates: {
    status?: "Pending Check" | "Approved" | "Removed";
    subject?: string;
    body?: string;
    body_html?: string;
  } = {};
  if (body.status === "Pending Check" || body.status === "Approved" || body.status === "Removed") updates.status = body.status;
  if (body.subject !== undefined) {
    if (typeof body.subject !== "string" || body.subject.length > 200) return NextResponse.json({ error: "The draft subject must be 200 characters or fewer." }, { status: 400 });
    updates.subject = body.subject;
  }
  if (body.body !== undefined) {
    if (typeof body.body !== "string" || body.body.length > 4000) return NextResponse.json({ error: "The draft body must be 4,000 characters or fewer." }, { status: 400 });
    updates.body = body.body;
  }
  if (body.bodyHtml !== undefined) {
    if (typeof body.bodyHtml !== "string" || body.bodyHtml.length > 20000) return NextResponse.json({ error: "Draft formatting is too large to save." }, { status: 400 });
    updates.body_html = body.bodyHtml;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid draft changes were provided." }, { status: 400 });
  }

  if (updates.status === "Removed") {
    const { data: attachments, error: attachmentLookupError } = await supabase.from("draft_attachments").select("id, storage_path, source_type").eq("draft_id", body.id);
    const attachmentTableNotInstalled = attachmentLookupError?.code === "42P01" || attachmentLookupError?.code === "PGRST205";
    if (attachmentLookupError && !attachmentTableNotInstalled) return NextResponse.json({ error: "Could not load attachments before removing the draft." }, { status: 503 });
    const storagePaths = (attachments ?? []).filter((item) => item.source_type === "draft").map((item) => item.storage_path);
    const campaignDefaultPaths = [...new Set((attachments ?? []).filter((item) => item.source_type === "campaign_default").map((item) => item.storage_path))];
    if (!attachmentTableNotInstalled && (attachments ?? []).length > 0) {
      if (storagePaths.length) {
        const { error } = await supabase.storage.from("draft-attachments").remove(storagePaths);
        if (error) return NextResponse.json({ error: "Could not remove the draft's attachments from storage." }, { status: 503 });
      }
      const { error } = await supabase.from("draft_attachments").delete().eq("draft_id", body.id);
      if (error) return NextResponse.json({ error: "The attachment files were removed, but their records could not be deleted." }, { status: 503 });
    }

    if (!attachmentTableNotInstalled && campaignDefaultPaths.length > 0) {
      const uniquePaths = [...new Set(campaignDefaultPaths)];
      for (const storagePath of uniquePaths) {
        const [{ data: activeDefault, error: defaultError }, { data: otherReferences, error: referencesError }] =
          await Promise.all([
            supabase.from("campaign_profile_attachments").select("id").eq("storage_path", storagePath).maybeSingle(),
            supabase.from("draft_attachments").select("id").eq("storage_path", storagePath),
          ]);
        if (defaultError || referencesError) {
          return NextResponse.json({ error: "Could not verify whether a previous campaign profile is still in use." }, { status: 503 });
        }
        if (activeDefault || (otherReferences ?? []).length > 0) continue;

        const { error: cleanupError } = await supabase.storage
          .from("draft-attachments")
          .remove([storagePath]);
        if (cleanupError) {
          return NextResponse.json({ error: "The draft was removed, but an unused company profile file could not be cleaned up." }, { status: 503 });
        }
      }
    }
  }


  const { data, error } = await supabase
    .from("drafts")
    .update(updates)
    .eq("id", body.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isMissingRichTextColumn(error) && updates.body_html !== undefined) {
      const plainTextUpdates = { ...updates };
      delete plainTextUpdates.body_html;
      const fallbackResult = await supabase.from("drafts").update(plainTextUpdates).eq("id", body.id).select("id").maybeSingle();
      if (fallbackResult.error) return NextResponse.json({ error: "Could not update the Lead Discovery draft." }, { status: 503 });
      if (!fallbackResult.data) return NextResponse.json({ error: "Lead Discovery draft was not found." }, { status: 404 });
      return NextResponse.json({ ok: true, warning: `${RICH_TEXT_MIGRATION_MESSAGE} The draft text was saved, but its formatting was not.` });
    }
    return NextResponse.json({ error: "Could not update the Lead Discovery draft." }, { status: 503 });
  }
  if (!data) {
    return NextResponse.json({ error: "Lead Discovery draft was not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
