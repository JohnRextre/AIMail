import type { AdminUserAccount, AdminUserRole, AdminUserStatus } from "@/components/dashboard/types";
import { createClient } from "@/lib/supabase/client";

const ACCESS_SUMMARY: Record<AdminUserRole, string> = {
  Employee: "Upload CSV, check drafts, save emails, send batches",
  Owner: "View all campaigns, sending logs, and team reports",
  "System Admin": "Manage sending rules, users, API keys, and blocked list",
};

type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  role: AdminUserRole;
  status: AdminUserStatus;
  access_summary: string;
  status_reason: string | null;
};

function mapProfile(row: ProfileRow): AdminUserAccount {
  return {
    id: row.id,
    name: row.full_name || row.email,
    email: row.email,
    role: row.role,
    status: row.status,
    accessSummary: row.access_summary,
    statusReason: row.status_reason ?? undefined,
  };
}

export async function fetchTeamMembers(): Promise<AdminUserAccount[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, status, access_summary, status_reason")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as ProfileRow[]).map(mapProfile);
}

export async function sendTeamInvite(
  input: {
    firstName: string;
    lastName: string;
    email: string;
    role: AdminUserRole;
  },
  options?: { resend?: boolean }
) {
  const supabase = createClient();
  const email = input.email.trim().toLowerCase();
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();

  const { data: existing, error: lookupError } = await supabase
    .from("profiles")
    .select("id, status")
    .ilike("email", email)
    .maybeSingle();

  if (lookupError) throw new Error(lookupError.message);
  if (existing && !options?.resend) {
    throw new Error("This email is already on the team.");
  }
  if (existing && options?.resend && existing.status !== "Invite Sent") {
    throw new Error("This email is already on the team.");
  }

  const response = await fetch("/api/invites", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName,
      lastName,
      email,
      role: input.role,
      resend: options?.resend === true,
    }),
  });
  const result = (await response.json()) as { error?: string };
  if (!response.ok) {
    throw new Error(result.error || "Could not send the invite.");
  }
}

export async function updateTeamMember(
  user: AdminUserAccount
) {
  const response = await fetch("/api/team-members", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      accessSummary: user.accessSummary,
      statusReason: user.statusReason,
    }),
  });
  const result = await response.json() as { error?: string };
  if (!response.ok) throw new Error(result.error || "Could not update the team member.");
}

export async function removeTeamMember(id: string) {
  const response = await fetch("/api/team-members", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  const result = await response.json() as { error?: string };
  if (!response.ok) throw new Error(result.error || "Could not remove the team member.");
}
