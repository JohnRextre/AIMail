import type { AccountActivity, QueueLogItem, QueueStatus } from "@/components/dashboard/types";
import { createClient } from "@/lib/supabase/client";

type QueueItemRecord = {
  id: string;
  draft_id: string | null;
  recipient: string;
  email: string;
  company: string;
  subject: string;
  body: string | null;
  scheduled_batch: string;
  status: QueueStatus;
  sent_at: string | null;
  failure_reason: string | null;
  checked_by: string | null;
  created_at: string;
};

type AccountActivityRecord = {
  id: string;
  action: string;
  detail: string;
  created_at: string;
};

const QUEUE_ITEM_COLUMNS =
  "id, draft_id, recipient, email, company, subject, body, scheduled_batch, status, sent_at, failure_reason, checked_by, created_at";
const ACCOUNT_ACTIVITY_COLUMNS = "id, action, detail, created_at";
const QUEUE_STATUSES: QueueStatus[] = ["Approved / Queued", "Sent", "Failed"];

function formatActivityTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function mapQueueItem(row: QueueItemRecord): QueueLogItem {
  if (!QUEUE_STATUSES.includes(row.status)) {
    throw new Error(`Unknown queue activity status: ${row.status}`);
  }

  return {
    id: row.id,
    draftId: row.draft_id ?? undefined,
    recipient: row.recipient,
    email: row.email,
    company: row.company,
    subject: row.subject,
    body: row.body ?? undefined,
    scheduledBatch: row.scheduled_batch,
    status: row.status,
    timestamp: formatActivityTime(row.sent_at ?? row.created_at),
    sortAt: row.sent_at ?? row.created_at,
    failureReason: row.failure_reason ?? undefined,
    checkedBy: row.checked_by ?? undefined,
  };
}

function mapAccountActivity(row: AccountActivityRecord): AccountActivity {
  return {
    id: row.id,
    action: row.action,
    detail: row.detail,
    time: formatActivityTime(row.created_at),
    sortAt: row.created_at,
  };
}

function isUuid(value: string | undefined): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
}

function toQueueItemPayload(item: QueueLogItem) {
  return {
    draft_id: isUuid(item.draftId) ? item.draftId : null,
    recipient: item.recipient,
    email: item.email,
    company: item.company,
    subject: item.subject,
    body: item.body ?? null,
    scheduled_batch: item.scheduledBatch,
    status: item.status,
    sent_at: item.status === "Sent" ? new Date().toISOString() : null,
    failure_reason: item.failureReason ?? null,
    checked_by: isUuid(item.checkedBy) ? item.checkedBy : null,
  };
}

export async function fetchQueueLogs(): Promise<QueueLogItem[]> {
  const { data, error } = await createClient()
    .from("queue_items")
    .select(QUEUE_ITEM_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw new Error(`Could not load activity logs: ${error.message}`);
  return ((data ?? []) as QueueItemRecord[]).map(mapQueueItem);
}

export async function createQueueLogs(items: QueueLogItem[]): Promise<QueueLogItem[]> {
  if (items.length === 0) return [];

  const { data, error } = await createClient()
    .from("queue_items")
    .insert(items.map(toQueueItemPayload))
    .select(QUEUE_ITEM_COLUMNS);

  if (error) throw new Error(`Could not save activity logs: ${error.message}`);
  if (!data || data.length !== items.length) {
    throw new Error("The activity log entries were not all saved.");
  }
  return (data as QueueItemRecord[]).map(mapQueueItem);
}

export async function updateQueueLogStatus(id: string, status: QueueStatus) {
  const { data, error } = await createClient()
    .from("queue_items")
    .update({
      status,
      sent_at: status === "Sent" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select(QUEUE_ITEM_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Could not update activity log: ${error?.message ?? "The entry was not found."}`);
  }
  return mapQueueItem(data as QueueItemRecord);
}

export async function updateQueueLogContent(
  id: string,
  subject: string,
  body: string,
) {
  const { data, error } = await createClient()
    .from("queue_items")
    .update({ subject, body })
    .eq("id", id)
    .select(QUEUE_ITEM_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Could not update activity log: ${error?.message ?? "The entry was not found."}`);
  }
  return mapQueueItem(data as QueueItemRecord);
}

export async function deleteQueueLog(id: string) {
  const { data, error } = await createClient()
    .from("queue_items")
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(`Could not remove activity log: ${error?.message ?? "The entry was not found."}`);
  }
}

export async function fetchAccountActivity(): Promise<AccountActivity[]> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) return [];

  const { data, error } = await supabase
    .from("account_activity")
    .select(ACCOUNT_ACTIVITY_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(`Could not load account events: ${error.message}`);
  return ((data ?? []) as AccountActivityRecord[]).map(mapAccountActivity);
}

export async function recordAccountActivity(action: string, detail: string) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before recording account activity.");

  const { data, error } = await supabase
    .from("account_activity")
    .insert({ user_id: user.id, action, detail })
    .select(ACCOUNT_ACTIVITY_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Could not record account activity: ${error?.message ?? "No event was returned."}`);
  }
  return mapAccountActivity(data as AccountActivityRecord);
}
