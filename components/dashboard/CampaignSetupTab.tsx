"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import {
  Clock,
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
  CAMPAIGN_PROFILE_FOLDER,
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  isAllowedAttachment,
} from "@/lib/campaign-defaults";
import { LEAD_DISCOVERY_INDUSTRIES } from "@/lib/lead-discovery";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import { HOUR_VALUES, MINUTE_VALUES, TimeWheelColumn } from "./TimeWheelColumn";
import {
  getTimeParts,
  toDisplayTime,
  toTimeInputValue,
  type TimeParts,
} from "./timeUtils";
import type { AISettings, CampaignPreset, CompanyProfileAttachment } from "./types";

interface CampaignPreviewDraft {
  subject: string;
  body: string;
}

interface CampaignPreview extends CampaignPreviewDraft {
  settingsSignature: string;
}

interface CampaignPreviewError {
  message: string;
  settingsSignature: string;
}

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
  onToast: (message: string) => void;
  onSavePreset: (name: string) => Promise<CampaignPreset>;
  onRenamePreset: (id: string, name: string) => Promise<CampaignPreset>;
  onDeletePreset: (id: string) => Promise<void>;
  onLoadPreset: (preset: CampaignPreset) => void;
  onGeneratePreview: (
    settings: Pick<AISettings, "goal" | "tone" | "instructions" | "companyWebsite">
  ) => Promise<CampaignPreviewDraft>;
  companyProfile: CompanyProfileAttachment | null;
  companyProfileAvailable: boolean;
  onCompanyProfileChange: (profile: CompanyProfileAttachment | null) => void;
  activeListName: string | null;
  activeContactCount: number;
  onOpenSavedLibrary: () => void;
}

const CAMPAIGN_GOAL_OPTIONS: OwnerSelectOption<string>[] = [
  { value: "Website & Web System Offer", label: "Website & Web System Offer" },
  { value: "Follow-Up", label: "Follow-Up" },
  { value: "Partnership", label: "Partnership" },
];

const TONE_OPTIONS: OwnerSelectOption<string>[] = [
  { value: "Friendly & Professional", label: "Friendly & Professional" },
  { value: "Direct & Short", label: "Direct & Short" },
  { value: "Warm & Helpful", label: "Warm & Helpful" },
];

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
  onToast,
  onSavePreset,
  onRenamePreset,
  onDeletePreset,
  onLoadPreset,
  onGeneratePreview,
  companyProfile,
  companyProfileAvailable,
  onCompanyProfileChange,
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
  const [selectedPresetId, setSelectedPresetId] = useState("");
  const [presetName, setPresetName] = useState("");
  const [presetBusy, setPresetBusy] = useState(false);
  const [confirmDeletePresetId, setConfirmDeletePresetId] = useState("");
  const [preview, setPreview] = useState<CampaignPreview | null>(null);
  const [previewError, setPreviewError] = useState<CampaignPreviewError | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [profileUploadBusy, setProfileUploadBusy] = useState(false);
  const [profileRemovalBusy, setProfileRemovalBusy] = useState(false);
  const sendingTimeValues = settings.sendingTimes
    .split(",")
    .map((time) => time.trim());
  const selectedPreset = campaignPresets.find((preset) => preset.id === selectedPresetId) ?? null;
  const previewSettings = {
    goal: settings.goal,
    tone: settings.tone,
    instructions: settings.instructions,
    companyWebsite: settings.companyWebsite,
  };
  const previewSettingsSignature = JSON.stringify(previewSettings);
  const formattedSavedAt = settingsLastSavedAt
    ? new Date(settingsLastSavedAt).toLocaleString()
    : null;

  const handleSavePreset = async () => {
    setPresetBusy(true);
    try {
      const preset = await onSavePreset(presetName);
      setSelectedPresetId(preset.id);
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
      setSelectedPresetId("");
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
    setPreviewLoading(true);
    setPreviewError(null);
    const settingsSignature = previewSettingsSignature;
    try {
      const generated = await onGeneratePreview(previewSettings);
      setPreview({ ...generated, settingsSignature });
    } catch (error) {
      setPreviewError({
        message: error instanceof Error ? error.message : "Could not generate the preview.",
        settingsSignature,
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleUploadCompanyProfile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!isAllowedAttachment(file.name, file.type)) {
      onToast("Attach a PDF, JPG, or PNG company profile.");
      return;
    }
    if (file.size < 1 || file.size > MAX_ATTACHMENT_FILE_SIZE) {
      onToast("The company profile must be 5 MB or smaller.");
      return;
    }

    setProfileUploadBusy(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const storagePath = `${CAMPAIGN_PROFILE_FOLDER}/${crypto.randomUUID()}`;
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
        response = await fetch("/api/lead-discovery/settings/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type,
            fileSize: file.size,
            storagePath,
          }),
        });
      } catch {
        throw new Error("Could not confirm the uploaded profile. Reload Campaign & AI Setup before trying again.");
      }
      const data = await response.json() as {
        error?: string;
        warning?: string;
        profile?: CompanyProfileAttachment;
      };
      if (!response.ok || !data.profile) {
        const { error: cleanupError } = await supabase.storage
          .from(DRAFT_ATTACHMENT_BUCKET)
          .remove([storagePath]);
        throw new Error(cleanupError
          ? `${data.error || "Could not save the company profile."} The uploaded file could not be cleaned up.`
          : data.error || "Could not save the company profile.");
      }

      onCompanyProfileChange(data.profile);
      onToast(data.warning ?? "Company profile saved and will be attached to new drafts.");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "Could not save the company profile.");
    } finally {
      setProfileUploadBusy(false);
    }
  };

  const handleRemoveCompanyProfile = async () => {
    setProfileRemovalBusy(true);
    try {
      const response = await fetch("/api/lead-discovery/settings/profile", {
        method: "DELETE",
      });
      const data = await response.json() as { error?: string; warning?: string };
      if (!response.ok) {
        throw new Error(data.error || "Could not remove the company profile.");
      }
      onCompanyProfileChange(null);
      onToast(data.warning ?? "Company profile removed from future drafts.");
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

        <div className="space-y-4 p-5 sm:p-6">
          <section className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <label className="text-xs font-semibold text-[#475569]">
                Your campaign presets
                <select
                  value={selectedPresetId}
                  onChange={(event) => {
                    const preset = campaignPresets.find((item) => item.id === event.target.value);
                    setSelectedPresetId(preset?.id ?? "");
                    setPresetName(preset?.name ?? "");
                    setConfirmDeletePresetId("");
                  }}
                  disabled={campaignPresetsLoading || presetBusy}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20 disabled:opacity-60"
                >
                  <option value="">
                    {campaignPresetsLoading ? "Loading presets..." : "Select a personal preset"}
                  </option>
                  {campaignPresets.map((preset) => (
                    <option key={preset.id} value={preset.id}>{preset.name}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#475569]">
                Preset name
                <input
                  maxLength={80}
                  value={presetName}
                  onChange={(event) => setPresetName(event.target.value)}
                  placeholder="e.g. Clinic outreach"
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSavePreset}
                disabled={presetBusy || !settingsLoaded || !presetName.trim()}
                className="rounded-lg bg-purple-100 px-3 py-2 text-xs font-semibold text-[#5B18E6] disabled:opacity-50"
              >
                {presetBusy ? "Saving..." : "Save as preset"}
              </button>
              <button
                type="button"
                onClick={() => selectedPreset && onLoadPreset(selectedPreset)}
                disabled={!selectedPreset || presetBusy}
                className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#5B18E6] disabled:opacity-50"
              >
                Load selected
              </button>
              <button
                type="button"
                onClick={handleRenamePreset}
                disabled={!selectedPreset || presetBusy || !presetName.trim() || presetName.trim() === selectedPreset?.name}
                className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#5B18E6] disabled:opacity-50"
              >
                Rename selected
              </button>
              {confirmDeletePresetId === selectedPresetId && selectedPreset ? (
                <>
                  <button
                    type="button"
                    onClick={handleDeletePreset}
                    disabled={presetBusy}
                    className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePresetId("")}
                    disabled={presetBusy}
                    className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeletePresetId(selectedPresetId)}
                  disabled={!selectedPreset || presetBusy}
                  className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                >
                  Delete selected
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#64748B]">
              Presets are private to your account. Loading one changes the form; save campaign settings to apply it to the shared workspace.
            </p>
          </section>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#14092A]">
                Campaign Goal
              </label>
              <OwnerSelect
                value={settings.goal}
                options={CAMPAIGN_GOAL_OPTIONS}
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
                options={TONE_OPTIONS}
                onChange={(tone) =>
                  onUpdateSettings({ ...settings, tone })
                }
                ariaLabel="Tone"
                containerClassName="mt-1.5 w-full"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-instructions"
              className="block text-xs font-semibold text-[#14092A]"
            >
              AI Instructions
            </label>
            <textarea
              id="ai-instructions"
              rows={3}
              value={settings.instructions}
              onChange={(e) =>
                onUpdateSettings({ ...settings, instructions: e.target.value })
              }
              className="mt-1.5 w-full resize-none rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <section className="space-y-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5">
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
                className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                Shared across the workspace. AI receives it as context and new drafts include a “Learn more about us” link. Save campaign settings to apply website changes.
              </p>
            </div>

            <div className="border-t border-purple-100 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#14092A]">
                    <FileText className="h-3.5 w-3.5 text-[#6D28D9]" />
                    Company Profile Attachment
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    Attached automatically to new drafts only. Extra files can still be added to individual drafts.
                  </p>
                  {companyProfile && (
                    <p className="mt-1.5 truncate text-xs font-medium text-[#475569]">
                      {companyProfile.fileName} · {Math.max(1, Math.ceil(companyProfile.fileSize / 1024))} KB
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {companyProfile && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveCompanyProfile()}
                      disabled={!settingsLoaded || profileRemovalBusy || profileUploadBusy || !companyProfileAvailable}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {profileRemovalBusy ? "Removing..." : "Remove"}
                    </button>
                  )}
                  <label className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B18E6] ${!settingsLoaded || profileUploadBusy || profileRemovalBusy || !companyProfileAvailable ? "pointer-events-none opacity-50" : ""}`}>
                    <FileText className="h-3.5 w-3.5" />
                    {!settingsLoaded ? "Loading..." : profileUploadBusy ? "Uploading..." : companyProfile ? "Replace file" : "Upload profile"}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      disabled={!settingsLoaded || profileUploadBusy || profileRemovalBusy || !companyProfileAvailable}
                      onChange={handleUploadCompanyProfile}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              {!companyProfileAvailable && (
                <p role="alert" className="mt-2 text-xs font-medium text-amber-800">
                  Run <code>supabase/draft-attachments.sql</code> in Supabase to enable the private company-profile attachment.
                </p>
              )}
              {companyProfileAvailable && (
                <p className="mt-2 text-[10px] text-[#64748B]">
                  Private PDF, JPG, or PNG · maximum 5 MB. Existing drafts are not changed when this file is replaced or removed.
                </p>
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
              <label
                htmlFor="lead-discovery-ai-rules"
                className="block text-xs font-semibold text-[#475569]"
              >
                What opportunities should AI prioritize?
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
              <div className="mt-3 grid gap-3 border-t border-purple-100 pt-3 sm:grid-cols-2">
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
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                  <datalist id="lead-discovery-industry-options">
                    {LEAD_DISCOVERY_INDUSTRIES.map((industry) => (
                      <option key={industry} value={industry} />
                    ))}
                  </datalist>
                  <span className="mt-1 block text-[11px] font-normal text-[#64748B]">
                    Choose a suggestion or type a custom industry.
                  </span>
                </label>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                    <div className="flex items-center rounded-xl border border-purple-200 bg-white focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-purple-500/20">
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
                        className="min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3 py-2 text-sm font-semibold text-[#14092A] outline-none focus:ring-0"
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
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-r-xl text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        <Clock className="h-4 w-4" />
                      </button>
                      {sendingTimeValues.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSendingTime(index)}
                          aria-label={`Remove daily sending time ${index + 1}`}
                          className="flex h-9 w-8 shrink-0 items-center justify-center rounded-r-xl text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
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
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/60 px-3 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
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

    </div>
  );
}
