import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to check recipient safety." }, { status: 401 });
  }

  let body: { email?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send a valid recipient email address." }, { status: 400 });
  }

  if (
    typeof body.email !== "string" ||
    body.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
  ) {
    return NextResponse.json({ error: "Send a valid recipient email address." }, { status: 400 });
  }

  const email = body.email.trim();
  const escapedEmail = email.replace(/[\\%_]/g, "\\$&");
  const { data, error } = await supabase
    .from("blocked_contacts")
    .select("email, reason")
    .ilike("email", escapedEmail)
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not verify the recipient against the blocked-contact list." }, { status: 503 });
  }

  return NextResponse.json({
    blocked: Boolean(data),
    reason: data?.reason ?? null,
  });
}
