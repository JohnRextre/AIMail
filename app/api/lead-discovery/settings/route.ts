import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { AISettings } from "@/components/dashboard/types";
import { toTimeInputValue } from "@/components/dashboard/timeUtils";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to load campaign settings." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("lead_discovery_settings")
    .select("enabled, ai_settings, search_location, search_industry, time_zone, daily_limit")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Could not load Lead Discovery settings. Apply the Supabase scheduler setup SQL first." },
      { status: 503 }
    );
  }

  return NextResponse.json({
    enabled: data?.enabled ?? false,
    aiSettings: data?.ai_settings ?? null,
    location: data?.search_location ?? "Philippines",
    industry: data?.search_industry ?? "All industries",
    timeZone: data?.time_zone ?? "Asia/Manila",
    dailyLimit: data?.daily_limit ?? 5,
  });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to save campaign settings." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!isRecord(parsed)) throw new Error("invalid body");
    body = parsed;
  } catch {
    return NextResponse.json({ error: "Send valid campaign settings." }, { status: 400 });
  }

  if (!isRecord(body.aiSettings)) {
    return NextResponse.json({ error: "Campaign settings are required." }, { status: 400 });
  }

  const settings = body.aiSettings as Partial<AISettings>;
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const industry = typeof body.industry === "string" ? body.industry.trim() : "";
  const timeZone = typeof body.timeZone === "string" ? body.timeZone.trim() : "";
  const enabled = body.enabled === true;
  const dailyTimes = typeof settings.sendingTimes === "string"
    ? settings.sendingTimes.split(",").map(toTimeInputValue).filter(Boolean)
    : [];
  const validSendingTimes =
    dailyTimes.length > 0 &&
    dailyTimes.length <= 10 &&
    new Set(dailyTimes).size === dailyTimes.length;

  if (
    typeof settings.goal !== "string" ||
    !settings.goal.trim() ||
    settings.goal.length > 120 ||
    typeof settings.tone !== "string" ||
    !settings.tone.trim() ||
    settings.tone.length > 120 ||
    typeof settings.instructions !== "string" ||
    settings.instructions.length > 2000 ||
    typeof settings.leadDiscoveryRules !== "string" ||
    settings.leadDiscoveryRules.length > 1000 ||
    typeof settings.sendingTimes !== "string" ||
    settings.sendingTimes.length > 500 ||
    !validSendingTimes ||
    location.length < 1 ||
    location.length > 100 ||
    industry.length < 1 ||
    industry.length > 80 ||
    !validTimeZone(timeZone)
  ) {
    return NextResponse.json({ error: "One or more campaign settings are invalid." }, { status: 400 });
  }

  const { error } = await supabase.from("lead_discovery_settings").upsert({
    id: 1,
    enabled,
    ai_settings: settings,
    search_location: location,
    search_industry: industry,
    time_zone: timeZone,
    daily_limit: 5,
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not save Lead Discovery settings. Apply the Supabase scheduler setup SQL first." },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, enabled, dailyLimit: 5 });
}
