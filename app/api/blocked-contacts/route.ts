import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type BlockedContactRow = {
  id: string;
  email: string;
  company: string;
  reason: string;
  reason_detail: string | null;
  created_at: string;
};

function mapBlockedContact(contact: BlockedContactRow) {
  return {
    id: contact.id,
    email: contact.email,
    company: contact.company,
    reason: contact.reason,
    reasonDetail: contact.reason_detail ?? undefined,
    dateAdded: new Date(contact.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };
}

async function getAdminSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, error: NextResponse.json({ error: "Sign in to manage blocked contacts." }, { status: 401 }) };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return { supabase, error: NextResponse.json({ error: "Could not verify blocked-contact permissions." }, { status: 503 }) };
  }
  if (profile?.role !== "System Admin") {
    return { supabase, error: NextResponse.json({ error: "Only system administrators can manage blocked contacts." }, { status: 403 }) };
  }

  return { supabase, user, error: null };
}

export async function GET() {
  const session = await getAdminSession();
  if (session.error) return session.error;

  const { data, error } = await session.supabase
    .from("blocked_contacts")
    .select("id, email, company, reason, reason_detail, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Could not load blocked contacts." }, { status: 503 });
  }

  return NextResponse.json({ contacts: (data ?? []).map(mapBlockedContact) });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session.error) return session.error;

  let body: { email?: unknown; company?: unknown; reasonDetail?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send valid blocked-contact details." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const company = typeof body.company === "string" ? body.company.trim() : "";
  const reasonDetail = typeof body.reasonDetail === "string" ? body.reasonDetail.trim() : "";

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (company.length > 160) {
    return NextResponse.json({ error: "Company name must be 160 characters or fewer." }, { status: 400 });
  }
  if (!reasonDetail || reasonDetail.length > 500) {
    return NextResponse.json({ error: "Enter a reason of 500 characters or fewer." }, { status: 400 });
  }

  const escapedEmail = email.replace(/[\\%_]/g, "\\$&");
  const { data: existingContact, error: existingContactError } = await session.supabase
    .from("blocked_contacts")
    .select("id")
    .ilike("email", escapedEmail)
    .limit(1)
    .maybeSingle();
  if (existingContactError) {
    return NextResponse.json({ error: "Could not verify whether this email is already blocked." }, { status: 503 });
  }
  if (existingContact) {
    return NextResponse.json({ error: "This email is already on the blocked-contact list." }, { status: 409 });
  }

  const { data, error } = await session.supabase
    .from("blocked_contacts")
    .insert({
      email,
      company,
      reason: "Added Manually",
      reason_detail: reasonDetail,
      protected: true,
      added_by: session.user.id,
    })
    .select("id, email, company, reason, reason_detail, created_at")
    .single();

  if (error?.code === "23505") {
    return NextResponse.json({ error: "This email is already on the blocked-contact list." }, { status: 409 });
  }
  if (error || !data) {
    return NextResponse.json({ error: "Could not add this blocked contact." }, { status: 503 });
  }

  return NextResponse.json({ contact: mapBlockedContact(data) }, { status: 201 });
}
