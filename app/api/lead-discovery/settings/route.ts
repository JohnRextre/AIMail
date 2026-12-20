import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { AISettings } from "@/components/dashboard/types";
import {
  isValidDailySendingTimes,
  toTimeInputValue,
} from "@/components/dashboard/timeUtils";
import {
  DEFAULT_COMPANY_PORTFOLIO_WEBSITE,
  normalizeHttpsWebsite,
} from "@/lib/campaign-defaults";
import {
  DEFAULT_CAMPAIGN_GOAL_OPTIONS,
  DEFAULT_WRITING_TONE_OPTIONS,
  MAX_CAMPAIGN_OPTION_LENGTH,
  MAX_CAMPAIGN_OPTIONS,
  normalizeCampaignOptions,
} from "@/lib/campaign-options";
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

function isValidCampaignOptions(value: unknown): value is string[] {
  if (
    !Array.isArray(value) ||
    value.length < 1 ||
    value.length > MAX_CAMPAIGN_OPTIONS
  ) {
    return false;
  }

  const normalized = value.map((option) =>
    typeof option === "string" ? option.trim().toLowerCase() : ""
  );
  return (
    value.every(
      (option, index) =>
        typeof option === "string" &&
        option === option.trim() &&
        option.length > 0 &&
        option.length <= MAX_CAMPAIGN_OPTION_LENGTH &&
        normalized.indexOf(normalized[index]) === index
    )
  );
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

  const { data: profiles, error: profileError } = await supabase
    .from("campaign_profile_attachments")
    .select("id, file_name, content_type, file_size, updated_at")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  const { error: presetProfileError } = await supabase
    .from("campaign_preset_profile_attachments")
    .select("id")
    .limit(1);
  const { data: workspaceSettings, error: workspaceSettingsError } = await supabase
    .from("workspace_settings")
    .select("company_name, website, portfolio_website, description, sending_window")
    .eq("id", 1)
    .maybeSingle();
  if (workspaceSettingsError) {
    return NextResponse.json(
      { error: "Could not load workspace campaign defaults. Apply the updated owner settings SQL first." },
      { status: 503 }
    );
  }
  const rawOwnerWebsite =
    typeof workspaceSettings?.website === "string" ? workspaceSettings.website.trim() : "";
  const ownerWebsite = rawOwnerWebsite ? normalizeHttpsWebsite(rawOwnerWebsite) : "";
  const rawOwnerPortfolioWebsite =
    typeof workspaceSettings?.portfolio_website === "string"
      ? workspaceSettings.portfolio_website.trim()
      : DEFAULT_COMPANY_PORTFOLIO_WEBSITE;
  const ownerPortfolioWebsite = rawOwnerPortfolioWebsite
    ? normalizeHttpsWebsite(rawOwnerPortfolioWebsite)
    : "";
  if (
    (rawOwnerWebsite && !ownerWebsite) ||
    Boolean(ownerWebsite && ownerWebsite.length > 512) ||
    (rawOwnerPortfolioWebsite && !ownerPortfolioWebsite) ||
    Boolean(ownerPortfolioWebsite && ownerPortfolioWebsite.length > 512)
  ) {
    return NextResponse.json(
      { error: "Update the Owner company and portfolio websites to valid HTTPS URLs before using Employee Campaign." },
      { status: 503 }
    );
  }
  const ownerCompanyProfile = {
    companyName:
      typeof workspaceSettings?.company_name === "string" && workspaceSettings.company_name.trim()
        ? workspaceSettings.company_name.trim()
        : "FSudoLab",
    description:
      typeof workspaceSettings?.description === "string" ? workspaceSettings.description : "",
    website: ownerWebsite || "",
    portfolioWebsite: ownerPortfolioWebsite || "",
  };
  if (
    ownerCompanyProfile.companyName.length > 120 ||
    ownerCompanyProfile.description.length > 2000
  ) {
    return NextResponse.json(
      { error: "Update Owner Settings: keep the company name to 120 characters and description to 2,000 characters." },
      { status: 503 }
    );
  }
  const savedSettings = isRecord(data?.ai_settings) ? data.ai_settings : null;
  const aiSettings = savedSettings
    ? {
        ...savedSettings,
        companyName: ownerCompanyProfile.companyName,
        companyDescription: ownerCompanyProfile.description,
        companyWebsite: ownerCompanyProfile.website,
        companyPortfolioWebsite: ownerCompanyProfile.portfolioWebsite,
      }
    : null;

  return NextResponse.json({
    enabled: data?.enabled ?? false,
    aiSettings,
    ownerCompanyProfile,
    hasSavedSettings: isRecord(data?.ai_settings) && Object.keys(data.ai_settings).length > 0,
    companyProfilesAvailable: !profileError && !presetProfileError,
    companyProfiles: (profiles ?? []).map((profile) => ({
      id: profile.id,
      fileName: profile.file_name,
      contentType: profile.content_type,
      fileSize: profile.file_size,
      updatedAt: profile.updated_at,
      isOwnerDefault: true,
    })),
    location: data?.search_location ?? "Philippines",
    industry: data?.search_industry ?? AUTO_DISCOVERY_INDUSTRY,
    timeZone: data?.time_zone ?? "Asia/Manila",
    dailyLimit: data?.daily_limit ?? 5,
    defaultSendingTimes: isValidDailySendingTimes(workspaceSettings?.sending_window)
      ? workspaceSettings.sending_window
      : null,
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
  const companyNameValue = settings.companyName ?? "";
  const companyDescriptionValue = settings.companyDescription ?? "";
  const selectedGoal = typeof settings.goal === "string" ? settings.goal : "";
  const selectedTone = typeof settings.tone === "string" ? settings.tone : "";
  const campaignGoalOptions = settings.campaignGoalOptions ??
    normalizeCampaignOptions(undefined, DEFAULT_CAMPAIGN_GOAL_OPTIONS, selectedGoal);
  const writingToneOptions = settings.writingToneOptions ??
    normalizeCampaignOptions(undefined, DEFAULT_WRITING_TONE_OPTIONS, selectedTone);
  const websiteValue = settings.companyWebsite ?? "";
  const companyWebsite = typeof websiteValue === "string" && websiteValue.trim()
    ? normalizeHttpsWebsite(websiteValue.trim())
    : "";
  const portfolioWebsiteValue = settings.companyPortfolioWebsite ?? "";
  const companyPortfolioWebsite =
    typeof portfolioWebsiteValue === "string" && portfolioWebsiteValue.trim()
      ? normalizeHttpsWebsite(portfolioWebsiteValue.trim())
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
    (settings.campaignGoalOptions !== undefined &&
      !isValidCampaignOptions(settings.campaignGoalOptions)) ||
    (settings.writingToneOptions !== undefined &&
      !isValidCampaignOptions(settings.writingToneOptions)) ||
    !isValidCampaignOptions(campaignGoalOptions) ||
    !campaignGoalOptions.includes(settings.goal) ||
    !isValidCampaignOptions(writingToneOptions) ||
    !writingToneOptions.includes(settings.tone) ||
    typeof settings.instructions !== "string" ||
    settings.instructions.length > 2000 ||
    (settings.companyName !== undefined && typeof settings.companyName !== "string") ||
    (typeof companyNameValue === "string" && companyNameValue.trim().length > 120) ||
    (settings.companyDescription !== undefined && typeof settings.companyDescription !== "string") ||
    (typeof companyDescriptionValue === "string" && companyDescriptionValue.length > 2000) ||
    (settings.companyWebsite !== undefined && typeof settings.companyWebsite !== "string") ||
    (typeof websiteValue === "string" && websiteValue.trim().length > 512) ||
    companyWebsite === null ||
    (typeof companyWebsite === "string" && companyWebsite.length > 512) ||
    (settings.companyPortfolioWebsite !== undefined && typeof settings.companyPortfolioWebsite !== "string") ||
    (typeof portfolioWebsiteValue === "string" && portfolioWebsiteValue.trim().length > 512) ||
    companyPortfolioWebsite === null ||
    (typeof companyPortfolioWebsite === "string" && companyPortfolioWebsite.length > 512) ||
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

  const sharedSettings = { ...settings };
  delete sharedSettings.companyName;
  delete sharedSettings.companyDescription;
  delete sharedSettings.companyWebsite;
  delete sharedSettings.companyPortfolioWebsite;

  const { data, error } = await supabase
    .from("lead_discovery_settings")
    .upsert({
      id: 1,
      enabled,
      ai_settings: {
        ...sharedSettings,
        campaignGoalOptions,
        writingToneOptions,
      },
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
