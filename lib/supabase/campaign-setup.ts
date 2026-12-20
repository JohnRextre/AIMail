import type { AISettings, CampaignPreset } from "@/components/dashboard/types";
import {
  normalizeHttpsWebsite,
} from "@/lib/campaign-defaults";
import { createClient } from "@/lib/supabase/client";

type CampaignPresetRecord = {
  id: string;
  name: string;
  settings: AISettings;
  updated_at: string;
};

function mapPreset(record: CampaignPresetRecord): CampaignPreset {
  return {
    id: record.id,
    name: record.name,
    settings: {
      ...record.settings,
      companyName: record.settings.companyName ?? "",
      companyDescription: record.settings.companyDescription ?? "",
      companyWebsite: record.settings.companyWebsite ?? "",
      companyPortfolioWebsite: record.settings.companyPortfolioWebsite ?? "",
    },
    updatedAt: record.updated_at,
  };
}

async function getSignedInUserId() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw new Error(`Could not verify your account: ${error.message}`);
  if (!user) throw new Error("Sign in again before saving campaign setup.");
  return { supabase, userId: user.id };
}

export async function fetchCampaignPresets(): Promise<CampaignPreset[]> {
  const { supabase } = await getSignedInUserId();
  const { data, error } = await supabase
    .from("campaign_presets")
    .select("id, name, settings, updated_at")
    .order("updated_at", { ascending: false });

  if (error) throw new Error(`Could not load campaign presets: ${error.message}`);
  return ((data ?? []) as CampaignPresetRecord[]).map(mapPreset);
}

export async function createCampaignPreset(
  name: string,
  settings: AISettings
): Promise<CampaignPreset> {
  const trimmedName = name.trim();
  if (!trimmedName || trimmedName.length > 80) {
    throw new Error("Preset name is required and must be 80 characters or fewer.");
  }

  const companyName = settings.companyName.trim();
  const companyDescription = settings.companyDescription.trim();
  const rawCompanyWebsite = settings.companyWebsite.trim();
  const companyWebsite = rawCompanyWebsite ? normalizeHttpsWebsite(rawCompanyWebsite) : "";
  const rawPortfolioWebsite = settings.companyPortfolioWebsite.trim();
  const companyPortfolioWebsite = rawPortfolioWebsite
    ? normalizeHttpsWebsite(rawPortfolioWebsite)
    : "";
  if (companyName.length > 120 || companyDescription.length > 2000) {
    throw new Error("Keep the company name to 120 characters and description to 2,000 characters.");
  }
  if (
    rawCompanyWebsite.length > 512 ||
    (rawCompanyWebsite && !companyWebsite) ||
    Boolean(companyWebsite && companyWebsite.length > 512)
  ) {
    throw new Error("Enter a valid HTTPS company website (512 characters or fewer).");
  }
  if (
    rawPortfolioWebsite.length > 512 ||
    (rawPortfolioWebsite && !companyPortfolioWebsite) ||
    Boolean(companyPortfolioWebsite && companyPortfolioWebsite.length > 512)
  ) {
    throw new Error("Enter a valid HTTPS company portfolio website (512 characters or fewer).");
  }
  const settingsToSave = {
    ...settings,
    companyName,
    companyDescription,
    companyWebsite: companyWebsite || "",
    companyPortfolioWebsite: companyPortfolioWebsite || "",
  };

  const { supabase, userId } = await getSignedInUserId();
  const { data, error } = await supabase
    .from("campaign_presets")
    .insert({ user_id: userId, name: trimmedName, settings: settingsToSave })
    .select("id, name, settings, updated_at")
    .single();

  if (error || !data) {
    if (error?.code === "23505") throw new Error("You already have a preset with that name.");
    throw new Error(`Could not save campaign preset: ${error?.message ?? "No preset was returned."}`);
  }
  return mapPreset(data as CampaignPresetRecord);
}

export async function renameCampaignPreset(id: string, name: string): Promise<CampaignPreset> {
  const trimmedName = name.trim();
  if (!trimmedName || trimmedName.length > 80) {
    throw new Error("Preset name is required and must be 80 characters or fewer.");
  }

  const { supabase } = await getSignedInUserId();
  const { data, error } = await supabase
    .from("campaign_presets")
    .update({ name: trimmedName, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, name, settings, updated_at")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") throw new Error("You already have a preset with that name.");
    throw new Error(`Could not rename campaign preset: ${error.message}`);
  }
  if (!data) throw new Error("Campaign preset was not found.");
  return mapPreset(data as CampaignPresetRecord);
}

export async function deleteCampaignPreset(id: string): Promise<void> {
  const { supabase } = await getSignedInUserId();
  const { data, error } = await supabase
    .from("campaign_presets")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(`Could not delete campaign preset: ${error.message}`);
  if (!data) throw new Error("Campaign preset was not found.");
}

export async function fetchSelectedContactListId(): Promise<string | null> {
  const { supabase, userId } = await getSignedInUserId();
  const { data, error } = await supabase
    .from("campaign_setup_preferences")
    .select("selected_contact_list_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(`Could not load your selected contact list: ${error.message}`);
  return data?.selected_contact_list_id ?? null;
}

export async function saveSelectedContactListId(id: string | null): Promise<void> {
  const { supabase, userId } = await getSignedInUserId();
  const { error } = await supabase
    .from("campaign_setup_preferences")
    .upsert(
      {
        user_id: userId,
        selected_contact_list_id: id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

  if (error) throw new Error(`Could not remember your selected contact list: ${error.message}`);
}
