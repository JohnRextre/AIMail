import type {
  OwnerCampaignItem,
  OwnerCampaignStatus,
  OwnerPendingDraftItem,
  UnsubscribeItem,
} from "@/components/dashboard/types";
import { createClient } from "@/lib/supabase/client";
import { fetchQueueLogs } from "@/lib/supabase/activity";
import { isValidDailySendingTimes } from "@/components/dashboard/timeUtils";
import { DEFAULT_COMPANY_PORTFOLIO_WEBSITE } from "@/lib/campaign-defaults";

export type OwnerWorkspaceSettings = {
  companyName: string;
  website: string;
  portfolioWebsite: string;
  description: string;
  senderName: string;
  sendingAddress: string;
  sendingDomain: string;
  dailyLimit: number;
  batchSize: number;
  defaultSendingTimes: string;
  campaignAlerts: boolean;
  sendingAlerts: boolean;
  teamAlerts: boolean;
};

const DEFAULT_OWNER_SETTINGS: OwnerWorkspaceSettings = {
  companyName: "FSudoLab",
  website: "",
  portfolioWebsite: DEFAULT_COMPANY_PORTFOLIO_WEBSITE,
  description: "",
  senderName: "FSudoLab Team",
  sendingAddress: "hello@fsudolab.com",
  sendingDomain: "fsudolab.com",
  dailyLimit: 100,
  batchSize: 25,
  defaultSendingTimes: "9:00 AM, 1:00 PM, 4:00 PM",
  campaignAlerts: true,
  sendingAlerts: true,
  teamAlerts: true,
};

export async function fetchOwnerSettings(): Promise<OwnerWorkspaceSettings> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("workspace_settings")
    .select("company_name, website, portfolio_website, description, sender_name, sending_address, sending_domain, daily_limit, batch_size, sending_window, campaign_alerts, sending_alerts, team_alerts")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(`Could not load owner settings: ${error.message}`);
  if (!data) return DEFAULT_OWNER_SETTINGS;
  const row = data as Record<string, unknown>;
  return {
    companyName: typeof row.company_name === "string" ? row.company_name : DEFAULT_OWNER_SETTINGS.companyName,
    website: typeof row.website === "string" ? row.website : "",
    portfolioWebsite: typeof row.portfolio_website === "string"
      ? row.portfolio_website
      : DEFAULT_OWNER_SETTINGS.portfolioWebsite,
    description: typeof row.description === "string" ? row.description : "",
    senderName: typeof row.sender_name === "string" ? row.sender_name : DEFAULT_OWNER_SETTINGS.senderName,
    sendingAddress: typeof row.sending_address === "string" ? row.sending_address : DEFAULT_OWNER_SETTINGS.sendingAddress,
    sendingDomain: typeof row.sending_domain === "string" ? row.sending_domain : DEFAULT_OWNER_SETTINGS.sendingDomain,
    dailyLimit: typeof row.daily_limit === "number" ? row.daily_limit : DEFAULT_OWNER_SETTINGS.dailyLimit,
    batchSize: typeof row.batch_size === "number" ? row.batch_size : DEFAULT_OWNER_SETTINGS.batchSize,
    defaultSendingTimes: isValidDailySendingTimes(row.sending_window) ? row.sending_window : DEFAULT_OWNER_SETTINGS.defaultSendingTimes,
    campaignAlerts: typeof row.campaign_alerts === "boolean" ? row.campaign_alerts : true,
    sendingAlerts: typeof row.sending_alerts === "boolean" ? row.sending_alerts : true,
    teamAlerts: typeof row.team_alerts === "boolean" ? row.team_alerts : true,
  };
}

export async function saveOwnerSettings(settings: OwnerWorkspaceSettings): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("workspace_settings")
    .upsert({
      id: 1,
      company_name: settings.companyName,
      website: settings.website,
      portfolio_website: settings.portfolioWebsite,
      description: settings.description,
      sender_name: settings.senderName,
      sending_address: settings.sendingAddress,
      sending_domain: settings.sendingDomain,
      daily_limit: settings.dailyLimit,
      batch_size: settings.batchSize,
      sending_window: settings.defaultSendingTimes,
      campaign_alerts: settings.campaignAlerts,
      sending_alerts: settings.sendingAlerts,
      team_alerts: settings.teamAlerts,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
  if (error) throw new Error(`Could not save owner settings: ${error.message}`);
}

export async function saveOwnerCompanyProfile(
  profile: Pick<OwnerWorkspaceSettings, "companyName" | "website" | "portfolioWebsite" | "description">
): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("workspace_settings")
    .update({
      company_name: profile.companyName,
      website: profile.website,
      portfolio_website: profile.portfolioWebsite,
      description: profile.description,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Could not save the company profile: ${error.message}`);
  if (!data) throw new Error("Could not save the company profile: Owner workspace settings are missing. Run supabase/schema.sql first.");
}

type CampaignRecord = {
  id: string;
  name: string;
  goal: string;
  tone: string;
  status: OwnerCampaignStatus;
  sent_count: number;
  total_count: number;
  sending_times: string;
  sample_subject: string;
  sample_body: string;
  created_by: string | null;
  checked_by: string | null;
};

type BlockedRecord = {
  id: string;
  email: string;
  company: string;
  reason: "Clicked Unsubscribe Link" | "Bounced / Failed" | "Added Manually";
  protected: boolean;
  created_at: string;
};

type PendingDraftRecord = {
  id: string;
  name: string;
  email: string;
  company: string;
  subject: string;
  body: string;
  body_html: string | null;
  campaign_id: string | null;
  created_at: string;
};

export async function fetchOwnerWorkspaceData() {
  const supabase = createClient();
  const [campaignResult, blockedResult, draftResult, profileResult, queueLogs] = await Promise.all([
    supabase
      .from("campaigns")
      .select("id, name, goal, tone, status, sent_count, total_count, sending_times, sample_subject, sample_body, created_by, checked_by")
      .order("updated_at", { ascending: false }),
    supabase
      .from("blocked_contacts")
      .select("id, email, company, reason, protected, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("drafts")
      .select("id, name, email, company, subject, body, body_html, campaign_id, created_at")
      .eq("status", "Pending Check")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, role"),
    fetchQueueLogs(),
  ]);

  if (campaignResult.error) throw new Error(`Could not load campaigns: ${campaignResult.error.message}`);
  if (blockedResult.error) throw new Error(`Could not load blocked contacts: ${blockedResult.error.message}`);
  if (draftResult.error) throw new Error(`Could not load pending drafts: ${draftResult.error.message}`);
  if (profileResult.error) throw new Error(`Could not load team profiles: ${profileResult.error.message}`);

  const profiles = (profileResult.data ?? []) as Array<{
    id: string;
    full_name: string;
    role: string;
  }>;
  const profileNames = new Map(profiles.map((profile) => [profile.id, profile.full_name]));
  const profileRoles = new Map(profiles.map((profile) => [profile.id, profile.role]));
  const queueLogsWithActors = queueLogs.map((log) => {
    const role = log.checkedBy ? profileRoles.get(log.checkedBy) : undefined;
    const checkedByRole: "Owner" | "Employee" | undefined =
      role === "Owner" || role === "Employee" ? role : undefined;
    return {
      ...log,
      checkedByName: log.checkedBy ? profileNames.get(log.checkedBy) : undefined,
      checkedByRole,
    };
  });
  const campaigns: OwnerCampaignItem[] = ((campaignResult.data ?? []) as unknown as CampaignRecord[])
    .map((campaign) => ({
      id: campaign.id,
      name: campaign.name,
      goal: campaign.goal,
      createdBy: (campaign.created_by && profileNames.get(campaign.created_by)) || "Team member",
      checkedBy: (campaign.checked_by && profileNames.get(campaign.checked_by)) || "Not assigned",
      batchSchedule: campaign.sending_times || "No schedule",
      sent: campaign.sent_count,
      total: campaign.total_count,
      status: campaign.status,
      aiTone: campaign.tone,
      sampleSubject: campaign.sample_subject,
      sampleBody: campaign.sample_body,
    }));
  const campaignNames = new Map(
    ((campaignResult.data ?? []) as unknown as CampaignRecord[])
      .map((campaign) => [campaign.id, campaign.name])
  );
  const pendingDrafts: OwnerPendingDraftItem[] = (
    (draftResult.data ?? []) as unknown as PendingDraftRecord[]
  ).map((draft) => ({
    id: draft.id,
    name: draft.name,
    email: draft.email,
    company: draft.company,
    subject: draft.subject,
    body: draft.body,
    bodyHtml: draft.body_html ?? undefined,
    campaignName: (draft.campaign_id && campaignNames.get(draft.campaign_id)) || "No campaign",
    createdAt: draft.created_at,
  }));

  const blockedContacts: UnsubscribeItem[] = ((blockedResult.data ?? []) as BlockedRecord[]).map((item) => ({
    id: item.id,
    email: item.email,
    company: item.company,
    reason: item.reason === "Clicked Unsubscribe Link"
      ? "Unsubscribed"
      : "Invalid / Bounced",
    dateRecorded: new Date(item.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    protected: item.protected,
  }));

  return {
    campaigns,
    blockedContacts,
    queueLogs: queueLogsWithActors,
    pendingDrafts,
  };
}
