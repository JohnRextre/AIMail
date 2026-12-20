import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";

async function requireOwnerOrAdmin() {
  const sessionClient = await createClient();
  const {
    data: { user },
  } = await sessionClient.auth.getUser();
  if (!user) return null;
  const { data: profile } = await sessionClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "Owner" && profile?.role !== "System Admin") return null;
  return { user, role: profile.role as "Owner" | "System Admin" };
}

export async function PATCH(request: Request) {
  const actor = await requireOwnerOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Only an owner or system admin can manage team members." }, { status: 403 });
  }

  const body = await request.json() as {
    id?: string;
    name?: string;
    email?: string;
    role?: "Employee" | "Owner" | "System Admin";
    status?: "Active" | "Invite Sent" | "Disabled";
    accessSummary?: string;
    statusReason?: string;
  };
  if (!body.id) return NextResponse.json({ error: "Team member ID is required." }, { status: 400 });

  const supabase = createServiceRoleClient();
  const { data: target } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", body.id)
    .maybeSingle();
  if (target?.role === "System Admin" && actor.role !== "System Admin") {
    return NextResponse.json({ error: "Only a system admin can manage another system admin." }, { status: 403 });
  }
  if (target?.role === "Owner" && actor.role === "Owner" && body.id !== actor.user.id) {
    return NextResponse.json({ error: "Owners cannot modify another owner." }, { status: 403 });
  }

  const nameParts = (body.name ?? "").trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] ?? "";
  const lastName = nameParts.slice(1).join(" ");
  const updates: Record<string, unknown> = {};
  if (body.name !== undefined) {
    updates.full_name = body.name.trim();
    updates.first_name = firstName;
    updates.last_name = lastName;
  }
  if (body.email !== undefined) updates.email = body.email.trim();
  if (body.role !== undefined) updates.role = body.role;
  if (body.status !== undefined) updates.status = body.status;
  if (body.accessSummary !== undefined) updates.access_summary = body.accessSummary;
  if (body.statusReason !== undefined) updates.status_reason = body.statusReason;

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", body.id)
    .select("id")
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Team member was not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const actor = await requireOwnerOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Only an owner or system admin can manage team members." }, { status: 403 });
  }
  const body = await request.json() as { id?: string };
  if (!body.id) return NextResponse.json({ error: "Team member ID is required." }, { status: 400 });
  const supabase = createServiceRoleClient();
  if (body.id === actor.user.id) {
    return NextResponse.json({ error: "You cannot remove your own account." }, { status: 403 });
  }
  const { data: target } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", body.id)
    .maybeSingle();
  if (target?.role === "System Admin" && actor.role !== "System Admin") {
    return NextResponse.json({ error: "Only a system admin can remove another system admin." }, { status: 403 });
  }
  if (target?.role === "Owner") {
    return NextResponse.json({ error: "Owner accounts cannot be removed by team management." }, { status: 403 });
  }
  const { error } = await supabase.auth.admin.deleteUser(body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
