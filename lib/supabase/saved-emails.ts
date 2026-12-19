import type { SavedEmailItem } from "@/components/dashboard/types";
import { createClient } from "@/lib/supabase/client";

type SavedEmailRecord = {
  id: string;
  title: string;
  tag: string;
  lead_source: string;
  subject: string;
  body: string;
  body_html: string | null;
  created_at: string;
};

export type SavedEmailSource = {
  type: "draft" | "queue";
  id: string;
};

export type SaveSavedEmailResult = {
  email: SavedEmailItem;
  created: boolean;
};

const SAVED_EMAIL_COLUMNS =
  "id, title, tag, lead_source, subject, body, body_html, created_at";

function mapSavedEmail(row: SavedEmailRecord): SavedEmailItem {
  if (row.lead_source !== "exa_search" && row.lead_source !== "manual") {
    throw new Error(`Saved draft "${row.id}" has an invalid lead source.`);
  }

  return {
    id: row.id,
    title: row.title,
    tag: row.tag,
    leadSource: row.lead_source,
    subject: row.subject,
    body: row.body,
    bodyHtml: row.body_html || undefined,
    createdAt: new Date(row.created_at).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };
}

export async function fetchSavedEmails(): Promise<SavedEmailItem[]> {
  const { data, error } = await createClient()
    .from("saved_emails")
    .select(SAVED_EMAIL_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load saved drafts: ${error.message}`);
  return ((data ?? []) as SavedEmailRecord[]).map(mapSavedEmail);
}

export async function createSavedEmail(
  item: Omit<SavedEmailItem, "id" | "createdAt">
): Promise<SavedEmailItem> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before saving a draft to the library.");

  const { data, error } = await supabase
    .from("saved_emails")
    .insert({
      title: item.title,
      tag: item.tag,
      lead_source: item.leadSource,
      subject: item.subject,
      body: item.body,
      body_html: item.bodyHtml ?? "",
      created_by: user.id,
    })
    .select(SAVED_EMAIL_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Could not save draft to the library: ${error?.message ?? "No draft was returned."}`);
  }
  return mapSavedEmail(data as SavedEmailRecord);
}

export async function saveSavedEmailOnce(
  item: Omit<SavedEmailItem, "id" | "createdAt">,
  source: SavedEmailSource
): Promise<SaveSavedEmailResult> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before saving a draft to the library.");

  const findExisting = async () => {
    const { data, error } = await supabase
      .from("saved_emails")
      .select(SAVED_EMAIL_COLUMNS)
      .eq("created_by", user.id)
      .eq("source_type", source.type)
      .eq("source_id", source.id)
      .maybeSingle();

    if (error) throw new Error(`Could not check the saved draft: ${error.message}`);
    return data ? mapSavedEmail(data as SavedEmailRecord) : null;
  };

  const existing = await findExisting();
  if (existing) return { email: existing, created: false };

  const { data, error } = await supabase
    .from("saved_emails")
    .insert({
      title: item.title,
      tag: item.tag,
      lead_source: item.leadSource,
      subject: item.subject,
      body: item.body,
      body_html: item.bodyHtml ?? "",
      created_by: user.id,
      source_type: source.type,
      source_id: source.id,
    })
    .select(SAVED_EMAIL_COLUMNS)
    .single();

  if (!error && data) {
    return { email: mapSavedEmail(data as SavedEmailRecord), created: true };
  }

  if (error?.code === "23505") {
    const duplicate = await findExisting();
    if (duplicate) return { email: duplicate, created: false };
  }

  throw new Error(
    `Could not save draft to the library: ${error?.message ?? "No draft was returned."}`
  );
}

export async function updateSavedEmail(
  id: string,
  item: Omit<SavedEmailItem, "id" | "createdAt">
): Promise<SavedEmailItem> {
  const { data, error } = await createClient()
    .from("saved_emails")
    .update({
      title: item.title,
      tag: item.tag,
      lead_source: item.leadSource,
      subject: item.subject,
      body: item.body,
      body_html: item.bodyHtml ?? "",
    })
    .eq("id", id)
    .select(SAVED_EMAIL_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Could not update saved draft: ${error?.message ?? "The draft was not found."}`);
  }
  return mapSavedEmail(data as SavedEmailRecord);
}

export async function deleteSavedEmail(id: string): Promise<void> {
  const { data, error } = await createClient()
    .from("saved_emails")
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(`Could not remove saved draft: ${error?.message ?? "The draft was not found."}`);
  }
}
