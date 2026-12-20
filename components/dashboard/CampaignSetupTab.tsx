"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Clock,
  Eye,
  FileText,
  FolderOpen,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  CAMPAIGN_PRESET_PROFILE_FOLDER,
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_COMPANY_PROFILE_ATTACHMENTS,
  MAX_DRAFT_ATTACHMENT_SIZE,
  DEFAULT_COMPANY_PORTFOLIO_WEBSITE,
  isAllowedAttachment,
} from "@/lib/campaign-defaults";
import { LEAD_DISCOVERY_INDUSTRIES } from "@/lib/lead-discovery";
import { OwnerSelect } from "./owner/OwnerSelect";
import { HOUR_VALUES, MINUTE_VALUES, TimeWheelColumn } from "./TimeWheelColumn";
import {
  getTimeParts,
  toDisplayTime,
  toTimeInputValue,
  type TimeParts,
} from "./timeUtils";
import type { AISettings, CampaignPreset, CompanyProfileAttachment } from "./types";

interface CampaignPreviewDraft { subject: string; body: string; }
interface CampaignPreview extends CampaignPreviewDraft { settingsSignature: string; }
interface CampaignPreviewError { message: string; settingsSignature: string; }

interface CampaignSetupTabProps {
  settings: AISettings;
  onUpdateSettings: (next: AISettings) => void;
  onSaveSettings: () => void;
  settingsAreDirty: boolean;
  settingsLoaded: boolean;
  settingsSaving: boolean;
  hasSavedSettings: boolean;
  settingsLastSavedAt: string | null;
  campaignPresets: CampaignPreset[];
  campaignPresetsLoading: boolean;
  selectedPresetId: string;
  onSelectedPresetChange: (id: string) => void;
  onToast: (message: string) => void;
  onSavePreset: (name: string) => Promise<CampaignPreset>;
  onRenamePreset: (id: string, name: string) => Promise<CampaignPreset>;
  onDeletePreset: (id: string) => Promise<void>;
  onLoadPreset: (preset: CampaignPreset) => void;
  onGeneratePreview: (
    settings: Pick<AISettings, "goal" | "tone" | "instructions" | "companyName" | "companyDescription" | "companyWebsite" | "companyPortfolioWebsite">
  ) => Promise<CampaignPreviewDraft>;
  onGenerateInstructions: (
    settings: Pick<AISettings, "goal" | "tone" | "instructions" | "companyName" | "companyDescription">,
    presetId: string
  ) => Promise<string>;
  companyProfiles: CompanyProfileAttachment[];
  companyProfilesAvailable: boolean;
  onCompanyProfilesChange: (profiles: CompanyProfileAttachment[]) => void;
  activeListName: string | null;
  activeContactCount: number;
  onOpenSavedLibrary: () => void;
}

const LEAD_DISCOVERY_RULE_STARTERS = [
  {
    label: "Appointment booking gaps",
    instruction:
      "Prioritize businesses that mention appointments but do not clearly show online booking. Treat this as a possible opportunity, not a confirmed problem.",
  },
  {
    label: "Plausible service opportunities",
    instruction:
      "Prioritize businesses with plausible web or software opportunities based on their business type. Do not claim a missing feature unless the website explicitly says so; phrase unverified needs as possibilities.",
  },
  {
    label: "Complementary services",
    instruction:
      "Favor complementary web or software services that fit the business's publicly stated products and services; do not recommend replacing working systems.",
  },
] as const;

export function CampaignSetupTab({
  settings,
  onUpdateSettings,
  onSaveSettings,
  settingsAreDirty,
  settingsLoaded,
  settingsSaving,
  hasSavedSettings,
  settingsLastSavedAt,
  campaignPresets,
  campaignPresetsLoading,
  selectedPresetId,
  onSelectedPresetChange,
  onToast,
  onSavePreset,
  onRenamePreset,
  onDeletePreset,
  onLoadPreset,
  onGeneratePreview,
  onGenerateInstructions,
  companyProfiles,
  companyProfilesAvailable,
  onCompanyProfilesChange,
  activeListName,
  activeContactCount,
  onOpenSavedLibrary,
}: CampaignSetupTabProps) {
  const [openSendingTimeIndex, setOpenSendingTimeIndex] = useState<number | null>(
    null
  );
  const [sendingTimePickerPlacement, setSendingTimePickerPlacement] = useState<
    "above" | "below"
  >("below");
  const [sendingTimePickerMaxHeight, setSendingTimePickerMaxHeight] = useState(0);
  const [sendingTimeError, setSendingTimeError] = useState("");
  const [presetName, setPresetName] = useState("");
  const [presetBusy, setPresetBusy] = useState(false);
  const [confirmDeletePresetId, setConfirmDeletePresetId] = useState("");
  const [preview, setPreview] = useState<CampaignPreview | null>(null);
  const [previewError, setPreviewError] = useState<CampaignPreviewError | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const previewRequestId = useRef(0);
  const [instructionsGenerating, setInstructionsGenerating] = useState(false);
  const [instructionsError, setInstructionsError] = useState<string | null>(null);
  const [instructionSuggestion, setInstructionSuggestion] = useState<{
    text: string;
    profileId: string;
  } | null>(null);
  const [profileUploadBusy, setProfileUploadBusy] = useState(false);
  const [profileRemovalBusy, setProfileRemovalBusy] = useState(false);
  const [profileCustomizeBusy, setProfileCustomizeBusy] = useState(false);
  const [profilesLoadedForPresetId, setProfilesLoadedForPresetId] = useState<string | null>(null);
  const [profileOverrideEnabled, setProfileOverrideEnabled] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState("");
  const [profilePreview, setProfilePreview] = useState<CompanyProfileAttachment | null>(null);
  const profileListLoading =
    settingsLoaded && profilesLoadedForPresetId !== selectedPresetId;
  const sendingTimeValues = settings.sendingTimes
    .split(",")
    .map((time) => time.trim());
  const selectedPreset = campaignPresets.find((preset) => preset.id === selectedPresetId) ?? null;
  const previewSettings = {
    goal: settings.goal,
    tone: settings.tone,
    instructions: settings.instructions,
    companyName: settings.companyName,
    companyDescription: settings.companyDescription,
    companyWebsite: settings.companyWebsite,
    companyPortfolioWebsite: settings.companyPortfolioWebsite,
  };
  const previewSettingsSignature = JSON.stringify(previewSettings);
  const formattedSavedAt = settingsLastSavedAt
    ? new Date(settingsLastSavedAt).toLocaleString()
    : null;
  const profileSignature = companyProfiles.map((profile) => profile.id).join(",");
  const activeInstructionSuggestion =
    companyProfiles.length > 0 && instructionSuggestion?.profileId === profileSignature
      ? instructionSuggestion
      : null;

  useEffect(() => {
    if (!profilePreview) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfilePreview(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [profilePreview]);

  useEffect(() => {
    if (!settingsLoaded) return;
    let active = true;
    const query = selectedPresetId
      ? `?presetId=${encodeURIComponent(selectedPresetId)}`
      : "";
    fetch(`/api/lead-discovery/settings/profile${query}`)
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          customized?: boolean;
          profiles?: CompanyProfileAttachment[];
        };
        if (!response.ok) throw new Error(data.error || "Could not load company profile attachments.");
        if (!active) return;
        setProfileLoadError("");
        onCompanyProfilesChange(data.profiles ?? []);
        setProfileOverrideEnabled(data.customized === true);
      })
      .catch(async (error) => {
        if (!active) return;
        const errorMessage =
          error instanceof Error ? error.message : "Could not load company profile attachments.";
        setProfileLoadError(errorMessage);
        setProfileOverrideEnabled(false);
        if (!selectedPresetId) {
          onCompanyProfilesChange([]);
          return;
        }
        try {
          const fallbackResponse = await fetch("/api/lead-discovery/settings/profile");
          const fallbackData = await fallbackResponse.json() as {
            error?: string;
            profiles?: CompanyProfileAttachment[];
          };
          if (!fallbackResponse.ok) {
            throw new Error(fallbackData.error || "Could not load Owner attachments.");
          }
          if (active) onCompanyProfilesChange(fallbackData.profiles ?? []);
        } catch (fallbackError) {
          if (!active) return;
          onCompanyProfilesChange([]);
          setProfileLoadError(
            `${errorMessage} ${fallbackError instanceof Error ? fallbackError.message : "Could not load Owner attachments."}`
          );
        }
      })
      .finally(() => {
        if (active) setProfilesLoadedForPresetId(selectedPresetId);
      });
    return () => {
      active = false;
    };
  }, [selectedPresetId, settingsLoaded, onCompanyProfilesChange]);

  const handleSavePreset = async () => {
    setPresetBusy(true);
    try {
      const preset = await onSavePreset(presetName);
      onSelectedPresetChange(preset.id);
      setPresetName(preset.name);
      onToast(`Saved preset "${preset.name}".`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "Could not save campaign preset.");
    } finally {
      setPresetBusy(false);
    }
  };

  const handleRenamePreset = async () => {
    if (!selectedPreset) return;
    setPresetBusy(true);
    try {
      const renamed = await onRenamePreset(selectedPreset.id, presetName);
      setPresetName(renamed.name);
      onToast(`Renamed preset to "${renamed.name}".`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "Could not rename campaign preset.");
    } finally {
      setPresetBusy(false);
    }
  };

  const handleDeletePreset = async () => {
    if (!selectedPreset) return;
    setPresetBusy(true);
    try {
      await onDeletePreset(selectedPreset.id);
      onSelectedPresetChange("");
      setPresetName("");
      setConfirmDeletePresetId("");
      onToast("Campaign preset deleted.");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "Could not delete campaign preset.");
    } finally {
      setPresetBusy(false);
    }
  };

  const handleGeneratePreview = async () => {
    const requestId = ++previewRequestId.current;
    setPreviewLoading(true);
    setPreviewError(null);
    const settingsSignature = previewSettingsSignature;
    try {
      const generated = await onGeneratePreview(previewSettings);
      if (requestId === previewRequestId.current) {
        setPreview({ ...generated, settingsSignature });
      }
    } catch (error) {
      if (requestId === previewRequestId.current) {
        setPreviewError({
          message: error instanceof Error ? error.message : "Could not generate the preview.",
          settingsSignature,
        });
      }
    } finally {
      if (requestId === previewRequestId.current) setPreviewLoading(false);
    }
  };

  const handleClearPreview = () => {
    previewRequestId.current += 1;
    setPreview(null);
    setPreviewError(null);
    setPreviewLoading(false);
  };

  const handleGenerateInstructions = async () => {
    if (companyProfiles.length === 0) return;
    setInstructionsGenerating(true);
    setInstructionsError(null);
    setInstructionSuggestion(null);
    try {
      const text = await onGenerateInstructions({
        goal: settings.goal,
        tone: settings.tone,
        instructions: settings.instructions,
        companyName: settings.companyName,
        companyDescription: settings.companyDescription,
      }, selectedPresetId);
      setInstructionSuggestion({ text, profileId: profileSignature });
    } catch (error) {
      setInstructionsError(
        error instanceof Error
          ? error.message
          : "Could not create AI instructions from the company profile."
      );
    } finally {
      setInstructionsGenerating(false);
    }
  };

  const handleAddLeadRule = (instruction: string) => {
    const currentRules = settings.leadDiscoveryRules.trim();
    if (currentRules.includes(instruction)) return;
    const nextRules = [currentRules, instruction].filter(Boolean).join("\n");
    if (nextRules.length > 1000) return;
    onUpdateSettings({ ...settings, leadDiscoveryRules: nextRules });
  };

  const handleUploadCompanyProfile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!selectedPresetId || !profileOverrideEnabled) {
      onToast("Customize Owner attachments for a personal preset before adding files.");
      return;
    }
    if (companyProfiles.length >= MAX_COMPANY_PROFILE_ATTACHMENTS) {
      onToast(`You can attach up to ${MAX_COMPANY_PROFILE_ATTACHMENTS} company profile files.`);
      return;
    }
    if (!isAllowedAttachment(file.name, file.type)) {
      onToast("Attach a PDF, JPG, or PNG company profile.");
      return;
    }
    if (file.size < 1 || file.size > MAX_ATTACHMENT_FILE_SIZE) {
      onToast("The company profile must be 5 MB or smaller.");
      return;
    }
    const totalSize = companyProfiles.reduce((total, profile) => total + profile.fileSize, 0);
    if (totalSize + file.size > MAX_DRAFT_ATTACHMENT_SIZE) {
      onToast("Company profile attachments cannot exceed 10 MB combined.");
      return;
    }

    setProfileUploadBusy(true);
    let storagePath: string | null = null;
    let supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
    let shouldCleanupStorage = true;
    try {
      supabase = createBrowserSupabaseClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw new Error(`Could not verify your account: ${userError.message}`);
      if (!user) throw new Error("Sign in again before adding preset attachments.");
      storagePath = `${CAMPAIGN_PRESET_PROFILE_FOLDER}/${user.id}/${selectedPresetId}/${crypto.randomUUID()}`;
      const { error: uploadError } = await supabase.storage
        .from(DRAFT_ATTACHMENT_BUCKET)
        .upload(storagePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) {
        throw new Error(`Could not upload the company profile: ${uploadError.message}`);
      }

      let response: Response;
      try {
        shouldCleanupStorage = false;
        response = await fetch(
          `/api/lead-discovery/settings/profile?presetId=${encodeURIComponent(selectedPresetId)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: file.name,
              contentType: file.type,
              fileSize: file.size,
              storagePath,
            }),
          }
        );
      } catch {
        throw new Error("Could not confirm the uploaded profile. Reload Campaign & AI Setup before trying again.");
      }
      const data = await response.json() as {
        error?: string;
        warning?: string;
        profile?: CompanyProfileAttachment;
      };
      if (!response.ok) {
        shouldCleanupStorage = true;
        throw new Error(data.error || "Could not save the company profile.");
      }
      const savedProfile = data.profile;
      if (!savedProfile) {
        throw new Error(data.error || "Could not save the company profile.");
      }

      onCompanyProfilesChange([...companyProfiles, savedProfile]);
      onToast(data.warning ?? "Attachment saved to this personal preset only.");
    } catch (error) {
      if (storagePath && supabase && shouldCleanupStorage) {
        const { error: cleanupError } = await supabase.storage
          .from(DRAFT_ATTACHMENT_BUCKET)
          .remove([storagePath]);
        if (cleanupError) {
          onToast(`${error instanceof Error ? error.message : "Could not save the company profile."} The uploaded file could not be cleaned up.`);
          return;
        }
      }
      const message = error instanceof Error ? error.message : "Could not save the company profile.";
      onToast(
        storagePath && !shouldCleanupStorage
          ? `${message} The server may have saved it; reload the attachment list before retrying.`
          : message
      );
    } finally {
      setProfileUploadBusy(false);
    }
  };

  const handleCustomizeCompanyProfiles = async () => {
    if (!selectedPresetId) return;
    setProfileCustomizeBusy(true);
    try {
      const response = await fetch(
        `/api/lead-discovery/settings/profile?presetId=${encodeURIComponent(selectedPresetId)}`,
        { method: "PUT" }
      );
      const data = await response.json() as {
        error?: string;
        customized?: boolean;
        profiles?: CompanyProfileAttachment[];
      };
      if (!response.ok || data.customized !== true) {
        throw new Error(data.error || "Could not customize Owner attachments for this preset.");
      }
      onCompanyProfilesChange(data.profiles ?? []);
      setProfileOverrideEnabled(true);
      onToast("Owner attachments copied to this preset. Future edits will stay private to it.");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "Could not customize Owner attachments.");
    } finally {
      setProfileCustomizeBusy(false);
    }
  };

  const handleRemoveCompanyProfile = async (profile: CompanyProfileAttachment) => {
    if (!selectedPresetId || !profileOverrideEnabled) return;
    setProfileRemovalBusy(true);
    try {
      const response = await fetch(
        `/api/lead-discovery/settings/profile?id=${encodeURIComponent(profile.id)}&presetId=${encodeURIComponent(selectedPresetId)}`,
        { method: "DELETE" }
      );
      const data = await response.json() as { error?: string; warning?: string };
      if (!response.ok) {
        throw new Error(data.error || "Could not remove the company profile.");
      }
      onCompanyProfilesChange(companyProfiles.filter((item) => item.id !== profile.id));
      if (profilePreview?.id === profile.id) setProfilePreview(null);
      onToast(data.warning ?? "Attachment removed from this preset only.");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "Could not remove the company profile.");
    } finally {
      setProfileRemovalBusy(false);
    }
  };

  useEffect(() => {
    if (openSendingTimeIndex === null) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target;
      const row =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-sending-time-picker]")
          : null;
      if (row?.dataset.sendingTimePicker !== String(openSendingTimeIndex)) {
        setOpenSendingTimeIndex(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenSendingTimeIndex(null);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openSendingTimeIndex]);

  const handleUpdateSendingTime = (index: number, time: string) => {
    const nextTimes = [...sendingTimeValues];
    nextTimes[index] = time;
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
  };

  const isSendingTimeTaken = (index: number, time: string) => {
    const normalizedTime = toTimeInputValue(time);
    return Boolean(normalizedTime) && sendingTimeValues.some(
      (currentTime, currentIndex) =>
        currentIndex !== index &&
        toTimeInputValue(currentTime) === normalizedTime
    );
  };

  const handleSelectSendingTime = (index: number, parts: TimeParts) => {
    const selectedTime = `${parts.hour}:${parts.minute} ${parts.period}`;
    if (isSendingTimeTaken(index, selectedTime)) {
      setSendingTimeError("Each daily sending time must be different.");
      return false;
    }

    const nextTimes = [...sendingTimeValues];
    nextTimes[index] = selectedTime;
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
    return true;
  };

  const handleBlurSendingTime = (index: number) => {
    const time = sendingTimeValues[index];
    const validTime = toTimeInputValue(time);
    if (!validTime) {
      if (time) setSendingTimeError("Enter a valid time or choose one from the picker.");
      return;
    }
    if (isSendingTimeTaken(index, validTime)) {
      setSendingTimeError("Each daily sending time must be different.");
      return;
    }

    const nextTimes = [...sendingTimeValues];
    nextTimes[index] = toDisplayTime(validTime);
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
  };

  const handleOpenSendingTimePicker = (
    index: number,
    button: HTMLButtonElement
  ) => {
    const buttonRect = button.getBoundingClientRect();
    const margin = 8;

    if (window.matchMedia("(min-width: 640px)").matches) {
      const spaceAbove = Math.max(0, buttonRect.top - margin);
      const spaceBelow = Math.max(
        0,
        window.innerHeight - buttonRect.bottom - margin
      );
      const placement =
        spaceBelow >= 350 ||
        (spaceAbove < 350 && spaceBelow >= spaceAbove)
          ? "below"
          : "above";

      setSendingTimePickerPlacement(placement);
      setSendingTimePickerMaxHeight(
        placement === "below" ? spaceBelow : spaceAbove
      );
    } else {
      setSendingTimePickerPlacement("below");
      setSendingTimePickerMaxHeight(
        Math.max(0, window.innerHeight - 76 - margin)
      );
    }

    setOpenSendingTimeIndex(index);
  };

  const handleAddSendingTime = () => {
    const nextTimes = sendingTimeValues.filter(Boolean);
    nextTimes.push("");
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
  };

  const handleRemoveSendingTime = (index: number) => {
    const nextTimes = sendingTimeValues.filter((_, timeIndex) => timeIndex !== index);
    if (nextTimes.length === 0) nextTimes.push("");
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setOpenSendingTimeIndex(null);
    setSendingTimeError("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#14092A]">Campaign Contact List</p>
          <p className="mt-1 text-xs text-[#64748B]">
            {activeListName
              ? `${activeListName} · ${activeContactCount} contacts selected`
              : "Contact lists are optional. Upload or choose one from Saved Library when you need it."}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSavedLibrary}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <FolderOpen className="h-4 w-4" />
          Open Saved Library
        </button>
      </div>

      {/* Right Card — Saved AI Campaign Settings */}
      <div className={`relative rounded-2xl border border-purple-100/80 bg-white shadow-sm ${openSendingTimeIndex === null ? "overflow-hidden" : "z-30 overflow-visible"}`}>
        <div className="flex items-start justify-between gap-3 rounded-t-2xl border-b border-purple-100 bg-purple-50/70 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-[#14092A]">
              Saved AI Campaign Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              AI uses these saved instructions to write your email drafts.
            </p>
            <p aria-live="polite" className="mt-2 text-xs font-semibold text-[#6D28D9]">
              {!settingsLoaded
                ? "Loading saved settings..."
                : settingsSaving
                  ? `Saving changes${formattedSavedAt ? ` · Last saved ${formattedSavedAt}` : ""}`
                  : settingsAreDirty
                    ? `Unsaved changes${formattedSavedAt ? ` · Last saved ${formattedSavedAt}` : ""}`
                    : hasSavedSettings
                      ? `Saved${formattedSavedAt ? ` · ${formattedSavedAt}` : ""}`
                      : "Not saved yet"}
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <section className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <label className="text-xs font-semibold text-[#475569]">
                Your campaign presets
                <OwnerSelect<string>
                  value={selectedPresetId}
                  options={campaignPresets.map((preset) => ({
                    value: preset.id,
                    label: preset.name,
                  }))}
                  onChange={(presetId) => {
                    const preset = campaignPresets.find((item) => item.id === presetId);
                    onSelectedPresetChange(preset?.id ?? "");
                    setPresetName(preset?.name ?? "");
                    setConfirmDeletePresetId("");
                  }}
                  ariaLabel="Your campaign presets"
                  placeholder={
                    campaignPresetsLoading
                      ? "Loading presets..."
                      : campaignPresets.length > 0
                        ? "Select a personal preset"
                        : "No personal presets saved"
                  }
                  disabled={campaignPresetsLoading || presetBusy}
                  containerClassName="mt-1.5 w-full"
                />
              </label>
              <label className="text-xs font-semibold text-[#475569]">
                Preset name
                <input
                  maxLength={80}
                  value={presetName}
                  onChange={(event) => setPresetName(event.target.value)}
                  placeholder="e.g. Clinic outreach"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSavePreset}
                disabled={presetBusy || !settingsLoaded || !presetName.trim()}
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-purple-100 px-3 text-xs font-semibold text-[#5B18E6] disabled:opacity-50"
              >
                {presetBusy ? "Saving..." : "Save as preset"}
              </button>
              <button
                type="button"
                onClick={() => selectedPreset && onLoadPreset(selectedPreset)}
                disabled={!selectedPreset || presetBusy}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-purple-200 bg-white px-3 text-xs font-semibold text-[#5B18E6] disabled:opacity-50"
              >
                Load selected
              </button>
              <button
                type="button"
                onClick={handleRenamePreset}
                disabled={!selectedPreset || presetBusy || !presetName.trim() || presetName.trim() === selectedPreset?.name}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-purple-200 bg-white px-3 text-xs font-semibold text-[#5B18E6] disabled:opacity-50"
              >
                Rename selected
              </button>
              {confirmDeletePresetId === selectedPresetId && selectedPreset ? (
                <>
                  <button
                    type="button"
                    onClick={handleDeletePreset}
                    disabled={presetBusy}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-50 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePresetId("")}
                    disabled={presetBusy}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-purple-200 bg-white px-3 text-xs font-semibold text-[#475569] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeletePresetId(selectedPresetId)}
                  disabled={!selectedPreset || presetBusy}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
                >
                  Delete selected
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#64748B]">
              Presets are private to your account. Campaign controls shared with the workspace are saved separately; company name, description, website, and portfolio website overrides stay in your personal preset.
            </p>
          </section>

          <section className="space-y-4 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-[#14092A]">Campaign content</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Company Description contains company facts. AI Instructions are writing rules for how drafts should use those facts.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#14092A]">
                  Campaign Goal
                </label>
                <OwnerSelect
                  value={settings.goal}
                  options={settings.campaignGoalOptions.map((option) => ({
                    value: option,
                    label: option,
                  }))}
                  onChange={(goal) =>
                    onUpdateSettings({ ...settings, goal })
                  }
                  ariaLabel="Campaign Goal"
                  containerClassName="mt-1.5 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14092A]">
                  Tone
                </label>
                <OwnerSelect
                  value={settings.tone}
                  options={settings.writingToneOptions.map((option) => ({
                    value: option,
                    label: option,
                  }))}
                  onChange={(tone) =>
                    onUpdateSettings({ ...settings, tone })
                  }
                  ariaLabel="Tone"
                  containerClassName="mt-1.5 w-full"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="ai-instructions"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  AI Instructions
                </label>
                <button
                  type="button"
                  onClick={handleGenerateInstructions}
                  disabled={
                    !settingsLoaded ||
                    !companyProfilesAvailable ||
                    companyProfiles.length === 0 ||
                    profileUploadBusy ||
                    profileRemovalBusy ||
                    instructionsGenerating
                  }
                  title={
                    companyProfiles.length === 0
                      ? "Upload a Company Profile Attachment first."
                      : "Generate instructions based on the uploaded company profile."
                  }
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {instructionsGenerating ? "Reading profile..." : "Generate from profile"}
                </button>
              </div>
              <textarea
                id="ai-instructions"
                rows={3}
                maxLength={2000}
                value={settings.instructions}
                onChange={(event) => {
                  setInstructionSuggestion(null);
                  setInstructionsError(null);
                  onUpdateSettings({ ...settings, instructions: event.target.value })
                }}
                className="mt-1.5 w-full resize-y rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                AI Instructions are different from Company Description: they guide tone, claims, and what to emphasize. Generate a suggestion from the company profile, review it, then save campaign settings to apply it.
              </p>
              {instructionsError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                  {instructionsError}
                </p>
              )}
              {activeInstructionSuggestion && (
                <div className="mt-3 rounded-xl border border-purple-200 bg-purple-50/70 p-3.5">
                  <p className="text-xs font-semibold text-[#4C1D95]">
                    AI suggestion from {companyProfiles.length} company profile {companyProfiles.length === 1 ? "file" : "files"}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#334155]">
                    {activeInstructionSuggestion.text}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSettings({
                          ...settings,
                          instructions: activeInstructionSuggestion.text,
                        });
                        setInstructionSuggestion(null);
                        onToast("AI instructions added. Save campaign settings to apply them.");
                      }}
                      className="rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5B18E6]"
                    >
                      Use these instructions
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstructionSuggestion(null)}
                      className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-purple-50"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-[#14092A]">Company profile</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Name, websites, and description default from Owner Settings. Save as a private preset to keep your edits; they will not change Owner Settings or other employees.
              </p>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <div>
                <label htmlFor="company-name" className="block text-xs font-semibold text-[#14092A]">
                  Company Name
                </label>
                <input
                  id="company-name"
                  type="text"
                  maxLength={120}
                  value={settings.companyName}
                  onChange={(event) =>
                    onUpdateSettings({ ...settings, companyName: event.target.value })
                  }
                  placeholder="Your company name"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div>
                <label htmlFor="company-website" className="flex items-center gap-1.5 text-xs font-semibold text-[#14092A]">
                  <Link2 className="h-3.5 w-3.5 text-[#6D28D9]" />
                  Company Website
                </label>
                <input
                  id="company-website"
                  type="url"
                  maxLength={512}
                  value={settings.companyWebsite}
                  onChange={(event) =>
                    onUpdateSettings({ ...settings, companyWebsite: event.target.value })
                  }
                  placeholder="https://yourcompany.com"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  Owner default; employee edits stay in the private campaign preset. Added to new drafts as a “Learn more about us” link.
                </p>
              </div>
              <div className="lg:col-span-2">
                <label htmlFor="company-description" className="block text-xs font-semibold text-[#14092A]">
                  Company Description
                </label>
                <textarea
                  id="company-description"
                  rows={3}
                  maxLength={2000}
                  value={settings.companyDescription}
                  onChange={(event) =>
                    onUpdateSettings({ ...settings, companyDescription: event.target.value })
                  }
                  placeholder="Briefly describe your company and what it offers"
                  className="mt-1.5 w-full resize-y rounded-xl border border-[#E2E8F0] bg-white px-3 py-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  Factual overview of the company and its services. AI uses this as context; it is not a set of writing instructions.
                </p>
              </div>
              <div>
                <label htmlFor="company-portfolio-website" className="flex items-center gap-1.5 text-xs font-semibold text-[#14092A]">
                  <Link2 className="h-3.5 w-3.5 text-[#6D28D9]" />
                  Company Portfolio Website
                </label>
                <input
                  id="company-portfolio-website"
                  type="url"
                  maxLength={512}
                  value={settings.companyPortfolioWebsite ?? DEFAULT_COMPANY_PORTFOLIO_WEBSITE}
                  onChange={(event) =>
                    onUpdateSettings({ ...settings, companyPortfolioWebsite: event.target.value })
                  }
                  placeholder="https://portfolio.yourcompany.com"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  Owner default; employee edits stay in the private campaign preset. Added to new drafts so recipients can view your previous work.
                </p>
              </div>
            </div>

            <div className="border-t border-purple-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#14092A]">
                    <FileText className="h-3.5 w-3.5 text-[#6D28D9]" />
                    Company Profile Attachments
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    Owner files are the default. Customize a personal preset to copy them; edits then replace the defaults only for that preset. The active files are used by Generate from profile and attached to its new drafts.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {selectedPresetId && !profileOverrideEnabled && (
                    <button
                      type="button"
                      onClick={() => void handleCustomizeCompanyProfiles()}
                      disabled={!settingsLoaded || profileListLoading || profileCustomizeBusy || !companyProfilesAvailable || Boolean(profileLoadError)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B18E6] disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {profileCustomizeBusy ? "Copying defaults..." : "Customize for this preset"}
                    </button>
                  )}
                  {profileOverrideEnabled && selectedPresetId && (
                    <label                     className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B18E6] ${!settingsLoaded || profileListLoading || profileUploadBusy || profileRemovalBusy || !companyProfilesAvailable || Boolean(profileLoadError) || companyProfiles.length >= MAX_COMPANY_PROFILE_ATTACHMENTS ? "pointer-events-none opacity-50" : ""}`}>
                      <Plus className="h-3.5 w-3.5" />
                      {profileUploadBusy ? "Uploading..." : "Add attachment"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        disabled={!settingsLoaded || profileListLoading || profileUploadBusy || profileRemovalBusy || !companyProfilesAvailable || Boolean(profileLoadError) || companyProfiles.length >= MAX_COMPANY_PROFILE_ATTACHMENTS}
                        onChange={handleUploadCompanyProfile}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
              {!companyProfilesAvailable && (
                <p role="alert" className="mt-2 text-xs font-medium text-amber-800">
                  Run <code>supabase/company-profile-scopes.sql</code> after the attachment and campaign preset SQL files to enable Owner defaults and private preset copies.
                </p>
              )}
              {profileLoadError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">{profileLoadError}</p>
              )}
              {companyProfilesAvailable && !selectedPresetId && (
                <p className="mt-2 text-[10px] text-[#64748B]">
                  Owner attachments are read-only here. Save or select a personal preset, then customize it to change attachments privately.
                </p>
              )}
              {companyProfilesAvailable && selectedPresetId && !profileOverrideEnabled && (
                <p className="mt-2 text-[10px] text-[#64748B]">
                  {profileListLoading ? "Loading preset attachments..." : "Owner defaults are read-only until you customize this preset."}
                </p>
              )}
              {companyProfilesAvailable && (
                <p className="mt-2 text-[10px] text-[#64748B]">
                  Private PDF, JPG, or PNG · up to {MAX_COMPANY_PROFILE_ATTACHMENTS} files, 5 MB each and 10 MB combined. Existing drafts are not changed when profiles are added or removed.
                </p>
              )}
              {companyProfiles.length > 0 && !profileListLoading && (
                <ul className="mt-3 space-y-2">
                  {companyProfiles.map((profile) => (
                    <li
                      key={profile.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-100 bg-white p-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#14092A]">{profile.fileName}</p>
                          <p className="text-[10px] text-[#64748B]">
                            {Math.max(1, Math.ceil(profile.fileSize / 1024))} KB · {profile.contentType === "application/pdf" ? "PDF" : "Image"}
                            {profile.isOwnerDefault ? " · Owner default" : profile.copiedFromOwner ? " · copied from Owner" : " · personal preset"}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setProfilePreview(profile)}
                          disabled={profileUploadBusy || profileRemovalBusy}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-purple-200 bg-white px-2.5 text-[11px] font-semibold text-[#5B18E6] hover:bg-purple-50 disabled:opacity-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveCompanyProfile(profile)}
                          disabled={!settingsLoaded || !profileOverrideEnabled || profileRemovalBusy || profileUploadBusy || !companyProfilesAvailable}
                          aria-label={`Remove ${profile.fileName}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {profileRemovalBusy ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <section className="rounded-xl border border-purple-100 bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#14092A]">AI draft preview</p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Uses one Gemini request and generic placeholders; preview is not saved or sent.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {(preview || previewError || previewLoading) && (
                  <button
                    type="button"
                    onClick={handleClearPreview}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-purple-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGeneratePreview}
                  disabled={previewLoading || !settingsLoaded}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-purple-100 px-3 py-2 text-xs font-semibold text-[#5B18E6] disabled:cursor-wait disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {previewLoading ? "Generating..." : "Generate preview"}
                </button>
              </div>
            </div>
            {previewError?.settingsSignature === previewSettingsSignature && (
              <p role="alert" className="mt-3 text-xs text-red-600">{previewError.message}</p>
            )}
            {preview?.settingsSignature === previewSettingsSignature && (
              <div className="mt-3 rounded-lg border border-purple-100 bg-[#FAF8FF] p-3 text-sm">
                <p className="font-semibold text-[#14092A]">Subject: {preview.subject}</p>
                <p className="mt-2 whitespace-pre-wrap text-[#475569]">{preview.body}</p>
              </div>
            )}
          </section>

          <details className="rounded-xl border border-purple-100 bg-[#FAF8FF]">
            <summary className="cursor-pointer px-3.5 py-3 text-sm font-semibold text-[#4C12C7]">
              Optional AI Rules for Lead Discovery
            </summary>
            <div className="border-t border-purple-100 p-3.5">
              <p className="text-xs leading-relaxed text-[#64748B]">
                Add a quick-start rule or write your own. The AI uses these as search preferences, not as verified facts.
              </p>
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Quick-start rules
                </p>
                <div className="flex flex-wrap gap-2">
                  {LEAD_DISCOVERY_RULE_STARTERS.map(({ label, instruction }) => {
                    const currentRules = settings.leadDiscoveryRules.trim();
                    const isAdded = currentRules.includes(instruction);
                    const nextLength =
                      currentRules.length + (currentRules ? 1 : 0) + instruction.length;
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={isAdded}
                        disabled={isAdded || nextLength > 1000}
                        onClick={() => handleAddLeadRule(instruction)}
                        className="rounded-full border border-purple-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#5B18E6] transition hover:bg-purple-100 disabled:cursor-default disabled:border-purple-100 disabled:bg-purple-50 disabled:text-[#64748B]"
                      >
                        {isAdded ? `Added · ${label}` : `+ ${label}`}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label
                htmlFor="lead-discovery-ai-rules"
                className="mt-3 block text-xs font-semibold text-[#475569]"
              >
                Your custom rules
              </label>
              <textarea
                id="lead-discovery-ai-rules"
                rows={3}
                maxLength={1000}
                value={settings.leadDiscoveryRules}
                onChange={(event) =>
                  onUpdateSettings({
                    ...settings,
                    leadDiscoveryRules: event.target.value,
                  })
                }
                placeholder="Example: Prioritize clinics that mention appointments but do not show an online booking option. Treat this as a possible opportunity, not a confirmed problem."
                className="mt-1.5 w-full resize-y rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
              <p className="mt-1 text-right text-[11px] text-[#64748B]">
                {settings.leadDiscoveryRules.length}/1000
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                These rules guide search relevance and summaries. They cannot override source evidence or contact-data safeguards.
              </p>
            </div>
          </details>

          <section className="rounded-xl border border-purple-100 bg-white p-3.5">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={settings.leadDiscoveryEnabled}
                onChange={(event) =>
                  onUpdateSettings({
                    ...settings,
                    leadDiscoveryEnabled: event.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 rounded border-purple-300 text-[#6D28D9] focus:ring-purple-500"
              />
              <span>
                <span className="block text-sm font-semibold text-[#14092A]">
                  Automatically discover leads each day
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[#64748B]">
                  Search at your Daily Sending Times and create up to {settings.draftCount} new drafts per day in Pending Check. Nothing is sent automatically.
                </span>
              </span>
            </label>
            {settings.leadDiscoveryEnabled && (
              <div className="mt-3 grid gap-3 border-t border-purple-100 pt-3 md:grid-cols-2">
                <label className="text-xs font-semibold text-[#475569]">
                  Search location
                  <input
                    type="text"
                    maxLength={100}
                    value={settings.leadDiscoveryLocation}
                    onChange={(event) =>
                      onUpdateSettings({
                        ...settings,
                        leadDiscoveryLocation: event.target.value,
                      })
                    }
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </label>
                <label className="text-xs font-semibold text-[#475569]">
                  Industry preference
                  <input
                    type="text"
                    list="lead-discovery-industry-options"
                    maxLength={80}
                    placeholder="Choose or enter an industry"
                    value={settings.leadDiscoveryIndustry}
                    onChange={(event) =>
                      onUpdateSettings({
                        ...settings,
                        leadDiscoveryIndustry: event.target.value,
                      })
                    }
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                  <datalist id="lead-discovery-industry-options">
                    {LEAD_DISCOVERY_INDUSTRIES.map((industry) => <option key={industry} value={industry} />)}
                  </datalist>
                  <span className="mt-1 block text-[11px] font-normal text-[#64748B]">Choose a suggestion or type a custom industry.</span>
                </label>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="draft-count"
                className="block text-xs font-semibold text-[#14092A]"
              >
                Daily Auto-Discovery Draft Limit
              </label>
              <input
                id="draft-count"
                type="number"
                min={1}
                max={5}
                step={1}
                value={settings.draftCount}
                onChange={(event) => {
                  const value = Number(event.target.value) || 1;
                  onUpdateSettings({
                    ...settings,
                    draftCount: Math.min(5, Math.max(1, Math.floor(value))),
                  });
                }}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                Applies to automatic discovery only. Limit: 1–5 drafts per day; every draft still needs review.
              </p>
            </div>

            <div>
              <label
                htmlFor="contacts-per-batch"
                className="block text-xs font-semibold text-[#14092A]"
              >
                Contacts per Batch
              </label>
              <input
                id="contacts-per-batch"
                type="number"
                min={1}
                max={50}
                value={settings.contactsPerBatch}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    contactsPerBatch: Number(e.target.value) || 1,
                  })
                }
                className="mt-1.5 min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="block text-xs font-semibold text-[#14092A]">
                Daily Sending Times
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569]">
                <Clock className="h-3 w-3 text-[#6D28D9]" />
                30–90s natural delay
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {sendingTimeValues.map((time, index) => {
                const timeParts = getTimeParts(time);
                const pickerOpen = openSendingTimeIndex === index;
                return (
                  <div
                    key={`sending-time-${index}`}
                    data-sending-time-picker={index}
                    className={`relative w-full sm:w-40 ${pickerOpen ? "z-40" : ""}`}
                  >
                    <div className="flex min-h-12 items-center rounded-xl border border-purple-200 bg-white focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-purple-500/20">
                      <input
                        type="text"
                        value={time}
                        onChange={(event) =>
                          handleUpdateSendingTime(index, event.target.value)
                        }
                        onBlur={() => handleBlurSendingTime(index)}
                        placeholder="9:00 AM"
                        aria-label={`Daily sending time ${index + 1}`}
                        aria-invalid={Boolean(
                          sendingTimeError &&
                            (!toTimeInputValue(time) ||
                              isSendingTimeTaken(index, time))
                        )}
                        className="min-h-12 min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3 text-sm font-semibold text-[#14092A] outline-none focus:ring-0"
                      />
                      <button
                        type="button"
                        onClick={(event) => {
                          if (pickerOpen) {
                            setOpenSendingTimeIndex(null);
                          } else {
                            handleOpenSendingTimePicker(
                              index,
                              event.currentTarget
                            );
                          }
                        }}
                        aria-label={`Choose daily sending time ${index + 1}`}
                        aria-haspopup="dialog"
                        aria-expanded={pickerOpen}
                        aria-controls={`daily-time-picker-${index}`}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-r-xl text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        <Clock className="h-4 w-4" />
                      </button>
                      {sendingTimeValues.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSendingTime(index)}
                          aria-label={`Remove daily sending time ${index + 1}`}
                          className="flex h-12 w-10 shrink-0 items-center justify-center rounded-r-xl text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {pickerOpen && (
                      <div
                        id={`daily-time-picker-${index}`}
                        role="dialog"
                        aria-label={`Choose daily sending time ${index + 1}`}
                        style={{ maxHeight: `${sendingTimePickerMaxHeight}px` }}
                        className={`fixed inset-x-3 bottom-[4.75rem] z-[70] mx-auto w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-purple-100 bg-white p-3.5 shadow-[0_16px_44px_rgba(20,9,42,0.2)] sm:absolute sm:inset-x-auto sm:left-0 sm:mx-0 sm:w-64 ${
                          sendingTimePickerPlacement === "above"
                            ? "sm:bottom-full sm:mb-2"
                            : "sm:top-full sm:mt-2"
                        }`}
                      >
                        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-purple-50/70 px-3 py-2.5">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                              Set sending time
                            </p>
                            <p
                              aria-live="polite"
                              className="mt-0.5 text-lg font-bold leading-tight text-[#14092A]"
                            >
                              {timeParts.hour}:{timeParts.minute} {timeParts.period}
                            </p>
                          </div>
                          <Clock className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <TimeWheelColumn
                            label="Hour"
                            values={HOUR_VALUES}
                            value={String(timeParts.hour).padStart(2, "0")}
                            onChange={(hour) =>
                              handleSelectSendingTime(index, {
                                ...timeParts,
                                hour: Number(hour),
                              })
                            }
                          />
                          <TimeWheelColumn
                            label="Minute"
                            values={MINUTE_VALUES}
                            value={timeParts.minute}
                            onChange={(minute) =>
                              handleSelectSendingTime(index, {
                                ...timeParts,
                                minute,
                              })
                            }
                          />
                        </div>
                        <div className="mt-2.5">
                          <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                            Period
                          </p>
                          <div
                            role="group"
                            aria-label="Period"
                            className="grid grid-cols-2 gap-1 rounded-xl bg-purple-50 p-1"
                          >
                            {(["AM", "PM"] as const).map((period) => {
                              const periodTime = `${timeParts.hour}:${timeParts.minute} ${period}`;
                              const unavailable = isSendingTimeTaken(
                                index,
                                periodTime
                              );
                              return (
                                <button
                                  key={period}
                                  type="button"
                                  disabled={unavailable}
                                  aria-pressed={timeParts.period === period}
                                  aria-label={`${period}${unavailable ? ", already used" : ""}`}
                                  onClick={() =>
                                    handleSelectSendingTime(index, {
                                      ...timeParts,
                                      period,
                                    })
                                  }
                                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                    timeParts.period === period
                                      ? "bg-[#6D28D9] text-white shadow-sm"
                                      : "text-[#475569] hover:bg-purple-100"
                                  }`}
                                >
                                  {period}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {sendingTimeError && (
                          <p role="alert" className="mt-2 text-center text-xs text-red-600">
                            {sendingTimeError}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpenSendingTimeIndex(null)}
                          className="mt-3 w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
                        >
                          Done
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={handleAddSendingTime}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/60 px-3 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add time
              </button>
            </div>
            {sendingTimeError && openSendingTimeIndex === null && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {sendingTimeError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onSaveSettings}
              disabled={settingsSaving || !settingsLoaded}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-600/20 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.02] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
            >
              <Sparkles className="h-4 w-4" />
              <span>{settingsSaving ? "Saving..." : "Save Campaign Settings"}</span>
            </button>
          </div>
        </div>
      </div>

      {profilePreview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setProfilePreview(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="company-profile-preview-title"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-purple-100 px-4 py-3">
              <div className="min-w-0">
                <h2 id="company-profile-preview-title" className="truncate text-sm font-semibold text-[#14092A]">
                  {profilePreview.fileName}
                </h2>
                <p className="text-[11px] text-[#64748B]">Private company profile preview</p>
              </div>
              <button
                type="button"
                onClick={() => setProfilePreview(null)}
                aria-label="Close attachment preview"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-purple-100 text-[#475569] hover:bg-purple-50"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto bg-[#F8FAFC] p-3 sm:p-5">
              {profilePreview.contentType === "application/pdf" ? (
                <iframe
                  src={`/api/lead-discovery/settings/profile?id=${encodeURIComponent(profilePreview.id)}`}
                  title={`Preview of ${profilePreview.fileName}`}
                  className="h-[70vh] min-h-[320px] w-full rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={`/api/lead-discovery/settings/profile?id=${encodeURIComponent(profilePreview.id)}`}
                  alt={profilePreview.fileName}
                  className="mx-auto max-h-[70vh] max-w-full rounded-lg object-contain"
                />
              )}
            </div>
          </section>
        </div>
      )}

    </div>
  );
}
