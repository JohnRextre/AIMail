import { createClient as createAuthClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const ROLES = new Set(["Employee", "Owner"]);

export async function POST(request: Request) {
  const sessionClient = await createClient();
  const {
    data: { user },
  } = await sessionClient.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in before sending an invite." }, { status: 401 });
  }

  const { data: profile } = await sessionClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "System Admin" && profile?.role !== "Owner") {
    return NextResponse.json({ error: "Only an admin or owner can invite teammates." }, { status: 403 });
  }

  const body = (await request.json()) as {
    firstName?: string;
    lastName?: string;
    email?: string;
    role?: string;
    resend?: boolean;
  };

  const email = body.email?.trim().toLowerCase() ?? "";
  const firstName = body.firstName?.trim() ?? "";
  const lastName = body.lastName?.trim() ?? "";
  const role = body.role ?? "";

  if (!firstName || !lastName || !email || !ROLES.has(role)) {
    return NextResponse.json({ error: "Enter a first name, last name, work email, and role." }, { status: 400 });
  }

  const { url, anonKey } = getSupabasePublicEnv();
  if (!url || !anonKey) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const mailer = createAuthClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: "implicit",
    },
  });

  const { error } = await mailer.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: !body.resend,
      emailRedirectTo: `${new URL(request.url).origin}/accept-invite`,
      data: {
        role,
        first_name: firstName,
        last_name: lastName,
        full_name: `${firstName} ${lastName}`,
        status: "Invite Sent",
      },
    },
  });

  if (error) {
    const message = /already registered|already exists|already been registered/i.test(error.message)
      ? "This email is already on the team."
      : error.message;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
