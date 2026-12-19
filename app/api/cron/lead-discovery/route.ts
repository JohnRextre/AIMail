import { NextResponse } from "next/server";
import type { AISettings } from "@/components/dashboard/types";
import {
  AUTO_DISCOVERY_INDUSTRY,
  isSharedBusinessEmail,
} from "@/lib/lead-discovery";
import { createServiceRoleClient } from "@/lib/supabase/service";

interface DiscoveryLead {
  company?: unknown;
  opportunity?: unknown;
  subject?: unknown;
  draftBody?: unknown;
  officialWebsite?: unknown;
  businessEmail?: unknown;
  emailSource?: unknown;
  url?: unknown;
}

interface LeadDiscoveryConfig {
  enabled: boolean;
  ai_settings: AISettings;
  search_location: string;
  search_industry: string;
  time_zone: string;
  daily_limit: number;
}

function getLocalDateTime(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

function parseDailyTime(value: string) {
  const match = value.trim().match(/^(1[0-2]|[1-9]):([0-5]\d)\s*(AM|PM)$/i);
  if (!match) return null;

  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hour += 12;
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

function getCampaignSettings(value: AISettings) {
  return {
    goal: value.goal,
    tone: value.tone,
    instructions: value.instructions,
    companyWebsite: value.companyWebsite ?? "",
    companyPortfolioWebsite: value.companyPortfolioWebsite ?? "",
    leadDiscoveryRules: value.leadDiscoveryRules,
  };
}

async function generateSearchKeyword(
  config: LeadDiscoveryConfig,
  apiKey: string
) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL || "gemini-3.5-flash-lite")}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{
            text: [
              "Produce one concise web-search query for Exa to discover real businesses that could plausibly benefit from a website, booking, ecommerce, or digital workflow system.",
              `Search location: ${config.search_location}.`,
              `Industry preference: ${config.search_industry === AUTO_DISCOVERY_INDUSTRY ? "Infer the industry from the search intent; do not constrain it to a fixed sector." : config.search_industry === "All industries" ? "No specific industry; search broadly." : config.search_industry}.`,
              `Campaign goal: ${config.ai_settings.goal}.`,
              `Optional Lead Discovery AI Rules: ${config.ai_settings.leadDiscoveryRules || "None"}.`,
              "Use conservative, evidence-seeking wording. Do not assume a business has a problem. Return only the query, with no quotes or explanation.",
            ].join("\n"),
          }],
        }],
        generationConfig: { maxOutputTokens: 100 },
      }),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini query generation returned HTTP ${response.status}.`);
  }

  const data = await response.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const keyword = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!keyword) throw new Error("Gemini did not return an automatic search query.");
  return keyword.replace(/^["']|["']$/g, "").slice(0, 100);
}

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized scheduler request." }, { status: 401 });
  }

  let supabase: ReturnType<typeof createServiceRoleClient>;
  try {
    supabase = createServiceRoleClient();
  } catch {
    return NextResponse.json(
      { error: "Lead Discovery scheduler requires SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 }
    );
  }

  const { data: config, error: configError } = await supabase
    .from("lead_discovery_settings")
    .select("enabled, ai_settings, search_location, search_industry, time_zone, daily_limit")
    .eq("id", 1)
    .maybeSingle();

  if (configError) {
    return NextResponse.json({ error: "Could not load scheduled Lead Discovery settings." }, { status: 503 });
  }
  if (!config || !config.enabled) {
    return NextResponse.json({ skipped: true, reason: "Daily Lead Discovery is disabled." });
  }

  const typedConfig = config as LeadDiscoveryConfig;
  let localDateTime: { date: string; time: string };
  try {
    localDateTime = getLocalDateTime(typedConfig.time_zone);
  } catch {
    return NextResponse.json({ error: "Lead Discovery has an invalid time zone." }, { status: 500 });
  }

  const times = [...new Set(
    typedConfig.ai_settings.sendingTimes
      .split(",")
      .map(parseDailyTime)
      .filter((time): time is string => Boolean(time))
  )].sort();
  if (!times.includes(localDateTime.time)) {
    return NextResponse.json({ skipped: true, reason: "No campaign sending time is due." });
  }

  const remainingSlots = times.filter((time) => time >= localDateTime.time).length;
  const { data: claimedRuns, error: claimError } = await supabase.rpc(
    "claim_lead_discovery_run",
    {
      p_run_date: localDateTime.date,
      p_run_slot: localDateTime.time,
      p_daily_limit: Math.min(5, typedConfig.daily_limit),
      p_slots_remaining: remainingSlots,
    }
  );

  if (claimError) {
    return NextResponse.json({ error: "Could not reserve today's Lead Discovery run." }, { status: 503 });
  }

  const claim = Array.isArray(claimedRuns) ? claimedRuns[0] as {
    run_id: string | null;
    batch_size: number;
  } | undefined : undefined;
  if (!claim?.run_id || !claim.batch_size) {
    return NextResponse.json({ skipped: true, reason: "This time slot already ran or today's limit is reached." });
  }

  let createdCount = 0;
  try {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    const appBaseUrl = process.env.APP_BASE_URL?.replace(/\/+$/, "");
    const cronBaseSecret = process.env.CRON_SECRET;
    if (!geminiApiKey || !appBaseUrl || !cronBaseSecret) {
      throw new Error("Set GEMINI_API_KEY, APP_BASE_URL, and CRON_SECRET for scheduled discovery.");
    }

    const keyword = await generateSearchKeyword(typedConfig, geminiApiKey);
    const response = await fetch(`${appBaseUrl}/api/leads/discover`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cronBaseSecret}`,
      },
      body: JSON.stringify({
        keyword,
        location: typedConfig.search_location,
        industry: typedConfig.search_industry,
        campaignSettings: getCampaignSettings(typedConfig.ai_settings),
      }),
      signal: AbortSignal.timeout(60000),
    });

    const searchData = await response.json() as { error?: string; leads?: DiscoveryLead[] };
    if (!response.ok) {
      throw new Error(searchData.error || `Lead search returned HTTP ${response.status}.`);
    }

    const candidates = (searchData.leads ?? []).filter((lead) =>
      typeof lead.company === "string" &&
      typeof lead.opportunity === "string" &&
      !lead.opportunity.toLowerCase().includes("no clear digital-system need is visible") &&
      typeof lead.subject === "string" &&
      typeof lead.draftBody === "string" &&
      lead.officialWebsite === true &&
      typeof lead.businessEmail === "string" &&
      typeof lead.emailSource === "string" &&
      isSharedBusinessEmail(lead.businessEmail, lead.emailSource)
    ).slice(0, claim.batch_size);

    if (candidates.length > 0) {
      const emails = candidates.map((lead) => (lead.businessEmail as string).toLowerCase());
      const [{ data: existingDrafts, error: draftsError }, { data: blockedContacts, error: blockedError }] =
        await Promise.all([
          supabase.from("drafts").select("email").in("email", emails),
          supabase.from("blocked_contacts").select("email").in("email", emails),
        ]);
      if (draftsError || blockedError) {
        throw new Error("Could not check existing drafts and blocked contacts.");
      }

      const existingEmails = new Set([
        ...(existingDrafts ?? []).map((draft) => draft.email.toLowerCase()),
        ...(blockedContacts ?? []).map((contact) => contact.email.toLowerCase()),
      ]);
      const newDrafts = candidates
        .filter((lead) => !existingEmails.has((lead.businessEmail as string).toLowerCase()))
        .map((lead) => ({
          name: `${String(lead.company).slice(0, 150)} team`,
          email: (lead.businessEmail as string).toLowerCase(),
          company: String(lead.company).slice(0, 160),
          context: `Lead Discovery: ${String(lead.opportunity).slice(0, 500)} Source: ${String(lead.url)} Inbox source: ${String(lead.emailSource)}. Verify the business and inbox before any outreach.`,
          category: typedConfig.search_industry === "Healthcare"
            ? "Clinics & Services"
            : typedConfig.search_industry === "Logistics"
              ? "Logistics & Operations"
              : typedConfig.search_industry === "Food & Beverage"
                ? "Retail & Stores"
                : null,
          subject: String(lead.subject).slice(0, 200),
          body: String(lead.draftBody).slice(0, 4000),
          status: "Pending Check",
        }));

      for (const draft of newDrafts) {
        const { error: insertError } = await supabase.from("drafts").insert(draft);
        if (insertError?.code === "23505") continue;
        if (insertError) throw new Error("Could not add generated leads to Pending Check.");
        createdCount += 1;
      }
    }

    const { error: finishError } = await supabase.rpc("finish_lead_discovery_run", {
      p_run_id: claim.run_id,
      p_status: "succeeded",
      p_created_count: createdCount,
      p_error_message: null,
    });
    if (finishError) throw new Error("Could not finalize the scheduled Lead Discovery run.");

    return NextResponse.json({ createdCount, runDate: localDateTime.date, runSlot: localDateTime.time });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scheduled Lead Discovery failed.";
    const { error: finishError } = await supabase.rpc("finish_lead_discovery_run", {
      p_run_id: claim.run_id,
      p_status: "failed",
      p_created_count: createdCount,
      p_error_message: message,
    });
    if (finishError) {
      return NextResponse.json({ error: `${message} Run status could not be finalized.` }, { status: 500 });
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
