import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { AISettings } from "@/components/dashboard/types";
import { toTimeInputValue } from "@/components/dashboard/timeUtils";
import { normalizeHttpsWebsite } from "@/lib/campaign-defaults";
import { AUTO_DISCOVERY_INDUSTRY } from "@/lib/lead-discovery";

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
    .select("enabled, ai_settings, search_location, search_industry, time_zone, daily_limit, updated_at")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Could not load Lead Discovery settings. Apply the Supabase scheduler setup SQL first." },
      { status: 503 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("campaign_default_attachments")
    .select("asset_id, file_name, content_type, file_size, updated_at")
    .eq("id", 1)
    .maybeSingle();
  const savedSettings = isRecord(data?.ai_settings) ? data.ai_settings : null;
  const aiSettings = savedSettings
    ? {
        ...savedSettings,
        companyWebsite: typeof savedSettings.companyWebsite === "string"
          ? savedSettings.companyWebsite
          : "",
      }
    : null;

  return NextResponse.json({
    enabled: data?.enabled ?? false,
    aiSettings,
    hasSavedSettings: isRecord(data?.ai_settings) && Object.keys(data.ai_settings).length > 0,
    companyProfileAvailable: !profileError,
    companyProfile: profile
      ? {
          id: profile.asset_id,
          fileName: profile.file_name,
          contentType: profile.content_type,
          fileSize: profile.file_size,
          updatedAt: profile.updated_at,
        }
      : null,
    location: data?.search_location ?? "Philippines",
    industry: data?.search_industry ?? AUTO_DISCOVERY_INDUSTRY,
    timeZone: data?.time_zone ?? "Asia/Manila",
    dailyLimit: data?.daily_limit ?? 5,
    updatedAt: data?.updated_at ?? null,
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
  const websiteValue = settings.companyWebsite ?? "";
  const companyWebsite = typeof websiteValue === "string" && websiteValue.trim()
    ? normalizeHttpsWebsite(websiteValue.trim())
    : "";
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
    (settings.companyWebsite !== undefined && typeof settings.companyWebsite !== "string") ||
    (typeof websiteValue === "string" && websiteValue.trim().length > 512) ||
    companyWebsite === null ||
    (typeof companyWebsite === "string" && companyWebsite.length > 512) ||
    typeof settings.leadDiscoveryRules !== "string" ||
    settings.leadDiscoveryRules.length > 1000 ||
    typeof settings.sendingTimes !== "string" ||
    settings.sendingTimes.length > 500 ||
    typeof settings.draftCount !== "number" ||
    !Number.isInteger(settings.draftCount) ||
    settings.draftCount < 1 ||
    settings.draftCount > 5 ||
    typeof settings.contactsPerBatch !== "number" ||
    !Number.isInteger(settings.contactsPerBatch) ||
    settings.contactsPerBatch < 1 ||
    settings.contactsPerBatch > 50 ||
    !validSendingTimes ||
    location.length < 1 ||
    location.length > 100 ||
    industry.length < 1 ||
    industry.length > 80 ||
    !validTimeZone(timeZone)
  ) {
    return NextResponse.json({ error: "One or more campaign settings are invalid." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("lead_discovery_settings")
    .upsert({
      id: 1,
      enabled,
      ai_settings: { ...settings, companyWebsite },
      search_location: location,
      search_industry: industry,
      time_zone: timeZone,
      daily_limit: settings.draftCount,
      updated_at: new Date().toISOString(),
    })
    .select("updated_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Could not save Lead Discovery settings. Apply the Supabase scheduler setup SQL first." },
      { status: 503 }
    );
  }

  return NextResponse.json({
    ok: true,
    enabled,
    dailyLimit: settings.draftCount,
    updatedAt: data.updated_at,
  });
}
