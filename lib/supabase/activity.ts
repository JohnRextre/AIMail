import type {
  AccountActivity,
  AdminAuditEvent,
  OwnerAccountActivity,
  QueueLogItem,
  QueueStatus,
} from "@/components/dashboard/types";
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

type OwnerAccountActivityRecord = AccountActivityRecord & {
  user_id: string;
};

type AdminAuditEventRecord = {
  id: string;
  actor_name: string;
  action: string;
  area: AdminAuditEvent["area"];
  activity_type: AdminAuditEvent["activityType"];
  target: string;
  details: string;
  previous_value: string;
  new_value: string;
  created_at: string;
};

const QUEUE_ITEM_COLUMNS =
  "id, draft_id, recipient, email, company, subject, body, scheduled_batch, status, sent_at, failure_reason, checked_by, created_at";
const ACCOUNT_ACTIVITY_COLUMNS = "id, action, detail, created_at";
const OWNER_ACCOUNT_ACTIVITY_COLUMNS = "id, user_id, action, detail, created_at";
const ADMIN_AUDIT_EVENT_COLUMNS =
  "id, actor_name, action, area, activity_type, target, details, previous_value, new_value, created_at";
const QUEUE_STATUSES: QueueStatus[] = ["Approved / Queued", "Sent", "Failed"];
const OWNER_VISIBLE_ACTIVITY_ACTIONS = new Set([
  "Contact list saved",
  "Contact list deleted",
  "Contact list renamed",
  "Contact added to list",
  "Contact updated in list",
  "Contact removed from list",
  "Filtered contact restored",
  "Filtered contact deleted",
  "Campaign settings updated",
  "Campaign preset created",
  "Campaign preset renamed",
  "Campaign preset deleted",
  "Company profile updated",
  "Company profile attachment added",
  "Company profile attachment removed",
  "Workspace settings updated",
  "Employee invited",
  "Employee access updated",
  "Employee removed",
  "Owner profile updated",
  "Draft updated",
  "Draft removed",
  "Drafts removed",
  "Saved draft to library",
  "Saved draft removed",
  "Saved draft updated",
  "Draft created",
  "Draft returned to Pending Check",
  "Queued draft updated",
]);

function formatActivityTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function mapAdminAuditEvent(row: AdminAuditEventRecord): AdminAuditEvent {
  return {
    id: row.id,
    actorName: row.actor_name,
    action: row.action,
    area: row.area,
    activityType: row.activity_type,
    target: row.target,
    details: row.details,
    previousValue: row.previous_value,
    newValue: row.new_value,
    time: formatActivityTime(row.created_at),
    sortAt: row.created_at,
  };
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

export async function fetchAdminAuditEvents(): Promise<AdminAuditEvent[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("audit_events")
    .select(ADMIN_AUDIT_EVENT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Could not load admin audit events: ${error.message}`);
  }
  return ((data ?? []) as AdminAuditEventRecord[]).map(mapAdminAuditEvent);
}

export async function recordAdminAuditEvent(input: {
  action: string;
  area: AdminAuditEvent["area"];
  activityType: AdminAuditEvent["activityType"];
  target: string;
  details: string;
  previousValue?: string;
  newValue?: string;
}) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before recording admin activity.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from("audit_events")
    .insert({
      actor_id: user.id,
      actor_name: profile?.full_name?.trim() || "System Admin",
      action: input.action,
      area: input.area,
      activity_type: input.activityType,
      target: input.target,
      details: input.details,
      previous_value: input.previousValue ?? "",
      new_value: input.newValue ?? "",
    })
    .select(ADMIN_AUDIT_EVENT_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(
      `Could not record admin activity: ${error?.message ?? "No event was returned."}`
    );
  }
  return mapAdminAuditEvent(data as AdminAuditEventRecord);
}

export async function fetchOwnerWorkActivity(): Promise<OwnerAccountActivity[]> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before viewing employee activity.");

  const { data: currentProfile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not verify workspace role: ${profileError.message}`);
  if (currentProfile?.role !== "Owner") {
    throw new Error("Only the workspace owner can view employee activity.");
  }

  const { data: peopleProfiles, error: peopleError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .in("role", ["Employee", "Owner"]);
  if (peopleError) throw new Error(`Could not load workspace profiles: ${peopleError.message}`);

  const people = new Map<string, { name: string; role: "Owner" | "Employee" }>();
  for (const profile of peopleProfiles ?? []) {
    if (profile.role !== "Owner" && profile.role !== "Employee") continue;
    people.set(profile.id, {
      name: profile.full_name?.trim() || profile.role,
      role: profile.role,
    });
  }
  const personIds = Array.from(people.keys());
  if (personIds.length === 0) return [];

  const [trackedResult, leadSearchResult] = await Promise.all([
    supabase
      .from("account_activity")
      .select(OWNER_ACCOUNT_ACTIVITY_COLUMNS)
      .in("user_id", personIds)
      .in("action", Array.from(OWNER_VISIBLE_ACTIVITY_ACTIONS))
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("account_activity")
      .select(OWNER_ACCOUNT_ACTIVITY_COLUMNS)
      .in("user_id", personIds)
      .like("action", "Lead Discovery search%")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  if (trackedResult.error) {
    throw new Error(`Could not load employee work activity: ${trackedResult.error.message}`);
  }
  if (leadSearchResult.error) {
    throw new Error(`Could not load Lead Discovery activity: ${leadSearchResult.error.message}`);
  }

  const records = [
    ...((trackedResult.data ?? []) as OwnerAccountActivityRecord[]),
    ...((leadSearchResult.data ?? []) as OwnerAccountActivityRecord[]),
  ].sort((first, second) =>
    Date.parse(second.created_at) - Date.parse(first.created_at)
  ).slice(0, 500);

  return records.flatMap((record) => {
    const person = people.get(record.user_id);
    if (!person) return [];
    return [{
      ...mapAccountActivity(record),
      actorId: record.user_id,
      actorName: person.name,
      actorRole: person.role,
    }];
  });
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
