import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to load pending lead drafts." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("drafts")
    .select("id, name, email, company, context, category, subject, body")
    .eq("status", "Pending Check")
    .like("context", "Lead Discovery:%")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Could not load Lead Discovery drafts. Apply the Supabase scheduler setup SQL first." },
      { status: 503 }
    );
  }

  return NextResponse.json({
    drafts: data ?? [],
  });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to update lead drafts." }, { status: 401 });
  }

  let body: { id?: unknown; status?: unknown; subject?: unknown; body?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send valid draft updates." }, { status: 400 });
  }

  if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) {
    return NextResponse.json({ error: "A valid draft ID is required." }, { status: 400 });
  }

  const updates: { status?: "Approved" | "Removed"; subject?: string; body?: string } = {};
  if (body.status === "Approved" || body.status === "Removed") updates.status = body.status;
  if (typeof body.subject === "string" && body.subject.length <= 200) updates.subject = body.subject;
  if (typeof body.body === "string" && body.body.length <= 4000) updates.body = body.body;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid draft changes were provided." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("drafts")
    .update(updates)
    .eq("id", body.id)
    .like("context", "Lead Discovery:%")
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not update the Lead Discovery draft." }, { status: 503 });
  }
  if (!data) {
    return NextResponse.json({ error: "Lead Discovery draft was not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
