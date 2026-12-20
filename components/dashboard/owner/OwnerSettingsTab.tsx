"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import {
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Globe,
  Mail,
  Plus,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useOwnerTheme } from "../DashboardShell";
import {
  fetchOwnerSettings,
  saveOwnerCompanyProfile,
  saveOwnerSettings,
} from "@/lib/supabase/owner";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { CompanyProfileAttachment } from "@/components/dashboard/types";
import {
  CAMPAIGN_PROFILE_FOLDER,
  DRAFT_ATTACHMENT_BUCKET,
  DEFAULT_COMPANY_PORTFOLIO_WEBSITE,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_COMPANY_PROFILE_ATTACHMENTS,
  MAX_DRAFT_ATTACHMENT_SIZE,
  isAllowedAttachment,
  normalizeHttpsWebsite,
} from "@/lib/campaign-defaults";
import {
  HOUR_VALUES,
  MINUTE_VALUES,
  TimeWheelColumn,
} from "../TimeWheelColumn";
import { getTimeParts, isValidDailySendingTimes, toDisplayTime, toTimeInputValue } from "../timeUtils";

type SendingTimeEditDraft = {
  index: number;
  hour: string;
  minute: string;
  period: "AM" | "PM";
};

export interface OwnerSettings {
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
}

const DEFAULT_SETTINGS: OwnerSettings = {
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

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-2.5 text-sm font-normal text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15";

function SettingToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 ${
        checked ? "bg-[#6D28D9]" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function OwnerSettingsTab({
  onRecordActivity,
}: {
  onRecordActivity: (action: string, detail: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<OwnerSettings | null>(null);
  const [storedSettings, setStoredSettings] = useState<OwnerSettings>(DEFAULT_SETTINGS);
  const [settingsReady, setSettingsReady] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [companyProfileSaveMessage, setCompanyProfileSaveMessage] = useState("");
  const [isSavingCompanyProfile, setIsSavingCompanyProfile] = useState(false);
  const [settingsLoadError, setSettingsLoadError] = useState("");
  const [sendingTimeError, setSendingTimeError] = useState("");
  const [companyProfiles, setCompanyProfiles] = useState<CompanyProfileAttachment[]>([]);
  const [companyProfilesAvailable, setCompanyProfilesAvailable] = useState(true);
  const [companyProfilesLoading, setCompanyProfilesLoading] = useState(true);
  const [companyProfileBusy, setCompanyProfileBusy] = useState(false);
  const [companyProfilesMessage, setCompanyProfilesMessage] = useState("");
  const [descriptionGenerating, setDescriptionGenerating] = useState(false);
  const [descriptionGenerationError, setDescriptionGenerationError] = useState("");
  const [descriptionSuggestion, setDescriptionSuggestion] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [openSendingTimeIndex, setOpenSendingTimeIndex] = useState<number | null>(null);
  const [sendingTimePickerPlacement, setSendingTimePickerPlacement] = useState<"above" | "below">("below");
  const [sendingTimePickerMaxHeight, setSendingTimePickerMaxHeight] = useState(0);
  const [sendingTimeEditDraft, setSendingTimeEditDraft] = useState<SendingTimeEditDraft | null>(null);
  const [openSection, setOpenSection] = useState<
    | "company"
    | "senderIdentity"
    | "defaults"
    | "notifications"
    | null
  >(null);
  const { isDarkTheme } = useOwnerTheme();
  useEffect(() => {
    let active = true;
    fetchOwnerSettings()
      .then((settings) => {
        if (active) {
          setStoredSettings(settings);
          setSettingsReady(true);
        }
      })
      .catch((error: Error) => {
        if (active) setSettingsLoadError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/lead-discovery/settings/profile?scope=owner")
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          profiles?: CompanyProfileAttachment[];
        };
        if (!response.ok) throw new Error(data.error || "Could not load Owner attachments.");
        if (active) {
          setCompanyProfiles(data.profiles ?? []);
          setCompanyProfilesAvailable(true);
          setCompanyProfilesMessage("");
        }
      })
      .catch((error: Error) => {
        if (!active) return;
        setCompanyProfiles([]);
        setCompanyProfilesAvailable(false);
        setCompanyProfilesMessage(error.message);
      })
      .finally(() => {
        if (active) setCompanyProfilesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (openSendingTimeIndex === null) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target;
      const row = target instanceof Element
        ? target.closest<HTMLElement>("[data-owner-sending-time-picker]")
        : null;
      if (row?.dataset.ownerSendingTimePicker !== String(openSendingTimeIndex)) {
        setOpenSendingTimeIndex(null);
        setSendingTimeEditDraft(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenSendingTimeIndex(null);
        setSendingTimeEditDraft(null);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openSendingTimeIndex]);
  const currentSettings = draft ?? storedSettings;
  const hasWorkspaceSettingsChanges =
    draft !== null &&
    (Object.keys(storedSettings) as (keyof OwnerSettings)[]).some(
      (key) => draft[key] !== storedSettings[key]
    );
  const normalizeWebsiteForComparison = (value: string) => {
    const trimmed = value.trim();
    return trimmed ? normalizeHttpsWebsite(trimmed) ?? trimmed : "";
  };
  const hasCompanyProfileChanges =
    currentSettings.companyName.trim() !== storedSettings.companyName.trim() ||
    normalizeWebsiteForComparison(currentSettings.website) !==
      normalizeWebsiteForComparison(storedSettings.website) ||
    normalizeWebsiteForComparison(currentSettings.portfolioWebsite) !==
      normalizeWebsiteForComparison(storedSettings.portfolioWebsite) ||
    currentSettings.description.trim() !== storedSettings.description.trim();

  const update = <K extends keyof OwnerSettings>(
    key: K,
    value: OwnerSettings[K]
  ) => {
    setDraft((current) => ({ ...(current ?? currentSettings), [key]: value }));
    setSaveMessage("");
    setCompanyProfileSaveMessage("");
    if (key === "description") setDescriptionSuggestion("");
  };

  const handleUploadCompanyProfile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!isAllowedAttachment(file.name, file.type)) {
      setCompanyProfilesMessage("Attach a PDF, JPG, or PNG company profile.");
      return;
    }
    if (file.size < 1 || file.size > MAX_ATTACHMENT_FILE_SIZE) {
      setCompanyProfilesMessage("Each company profile file must be 5 MB or smaller.");
      return;
    }
    if (companyProfiles.length >= MAX_COMPANY_PROFILE_ATTACHMENTS) {
      setCompanyProfilesMessage(`You can add up to ${MAX_COMPANY_PROFILE_ATTACHMENTS} company profile files.`);
      return;
    }
    const totalSize = companyProfiles.reduce((total, profile) => total + profile.fileSize, 0);
    if (totalSize + file.size > MAX_DRAFT_ATTACHMENT_SIZE) {
      setCompanyProfilesMessage("Company profile attachments cannot exceed 10 MB combined.");
      return;
    }

    setCompanyProfileBusy(true);
    setCompanyProfilesMessage("");
    let storagePath: string | null = null;
    let supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
    let shouldCleanupStorage = true;
    try {
      supabase = createBrowserSupabaseClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw new Error(`Could not verify your account: ${userError.message}`);
      if (!user) throw new Error("Sign in again before adding Owner attachments.");

      storagePath = `${CAMPAIGN_PROFILE_FOLDER}/${crypto.randomUUID()}`;
      const { error: uploadError } = await supabase.storage
        .from(DRAFT_ATTACHMENT_BUCKET)
        .upload(storagePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) {
        if (/row-level security policy/i.test(uploadError.message)) {
          throw new Error("Supabase blocked this upload. Apply supabase/company-profile-scopes.sql, then reload.");
        }
        throw new Error(`Could not upload the company profile: ${uploadError.message}`);
      }

      shouldCleanupStorage = false;
      const response = await fetch("/api/lead-discovery/settings/profile?scope=owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
          storagePath,
        }),
      });
      if (!response.ok) {
        shouldCleanupStorage = true;
        const data = await response.json() as { error?: string };
        throw new Error(data.error || "Could not save the Owner attachment.");
      }
      const data = await response.json() as {
        error?: string;
        profile?: CompanyProfileAttachment;
      };
      const savedProfile = data.profile;
      if (!savedProfile) {
        throw new Error(data.error || "Could not save the Owner attachment.");
      }
      setCompanyProfiles((profiles) => [...profiles, savedProfile]);
      await onRecordActivity(
        "Company profile attachment added",
        `Added "${savedProfile.fileName}" to company profile attachments.`
      );
    } catch (error) {
      if (storagePath && supabase && shouldCleanupStorage) {
        const { error: cleanupError } = await supabase.storage
          .from(DRAFT_ATTACHMENT_BUCKET)
          .remove([storagePath]);
        if (cleanupError) {
          setCompanyProfilesMessage(`${error instanceof Error ? error.message : "Could not save the Owner attachment."} The uploaded file could not be cleaned up.`);
          return;
        }
      }
      const message = error instanceof Error ? error.message : "Could not save the Owner attachment.";
      setCompanyProfilesMessage(
        storagePath && !shouldCleanupStorage
          ? `${message} The server may have saved it; reload the attachment list before retrying.`
          : message
      );
    } finally {
      setCompanyProfileBusy(false);
    }
  };

  const handleRemoveCompanyProfile = async (profile: CompanyProfileAttachment) => {
    setCompanyProfileBusy(true);
    setCompanyProfilesMessage("");
    try {
      const response = await fetch(
        `/api/lead-discovery/settings/profile?scope=owner&id=${encodeURIComponent(profile.id)}`,
        { method: "DELETE" }
      );
      const data = await response.json() as { error?: string; warning?: string };
      if (!response.ok) throw new Error(data.error || "Could not remove the Owner attachment.");
      setCompanyProfiles((profiles) => profiles.filter((item) => item.id !== profile.id));
      setCompanyProfilesMessage(data.warning ?? "Owner attachment removed. Existing drafts are unchanged.");
      await onRecordActivity(
        "Company profile attachment removed",
        `Removed "${profile.fileName}" from company profile attachments.`
      );
    } catch (error) {
      setCompanyProfilesMessage(error instanceof Error ? error.message : "Could not remove the Owner attachment.");
    } finally {
      setCompanyProfileBusy(false);
    }
  };

  const handleGenerateCompanyDescription = async () => {
    setDescriptionGenerating(true);
    setDescriptionGenerationError("");
    setDescriptionSuggestion("");
    try {
      const response = await fetch("/api/owner/company-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName: currentSettings.companyName }),
      });
      const data = await response.json() as {
        error?: string;
        description?: string;
      };
      if (!response.ok || !data.description) {
        throw new Error(data.error || "Could not generate the company description.");
      }
      setDescriptionSuggestion(data.description);
    } catch (error) {
      setDescriptionGenerationError(
        error instanceof Error ? error.message : "Could not generate the company description."
      );
    } finally {
      setDescriptionGenerating(false);
    }
  };

  const handleSaveCompanyProfile = async () => {
    const companyName = currentSettings.companyName.trim();
    const rawWebsite = currentSettings.website.trim();
    const website = rawWebsite ? normalizeHttpsWebsite(rawWebsite) : "";
    const rawPortfolioWebsite = currentSettings.portfolioWebsite.trim();
    const portfolioWebsite = rawPortfolioWebsite
      ? normalizeHttpsWebsite(rawPortfolioWebsite)
      : "";
    const description = currentSettings.description.trim();
    if (
      companyName.length > 120 ||
      description.length > 2000 ||
      rawWebsite.length > 512 ||
      rawPortfolioWebsite.length > 512
    ) {
      setCompanyProfileSaveMessage("Could not save: keep the company name to 120 characters, websites to 512, and description to 2,000 or fewer.");
      return;
    }
    if ((rawWebsite && !website) || (rawPortfolioWebsite && !portfolioWebsite)) {
      setCompanyProfileSaveMessage("Could not save: enter valid HTTPS company and portfolio websites.");
      return;
    }

    const companyProfile = {
      companyName,
      website: website || "",
      portfolioWebsite: portfolioWebsite || "",
      description,
    };
    setIsSavingCompanyProfile(true);
    setCompanyProfileSaveMessage("");
    try {
      await saveOwnerCompanyProfile(companyProfile);
      setStoredSettings((current) => ({ ...current, ...companyProfile }));
      setDraft((current) => current ? { ...current, ...companyProfile } : null);
      setCompanyProfileSaveMessage("Company profile saved to the workspace.");
      await onRecordActivity("Company profile updated", "Updated company profile details and websites.");
    } catch (error) {
      setCompanyProfileSaveMessage(
        error instanceof Error ? error.message : "Could not save the company profile."
      );
    } finally {
      setIsSavingCompanyProfile(false);
    }
  };

  const saveSettings = async () => {
    const current = draft ?? currentSettings;
    const companyName = current.companyName.trim();
    const rawWebsite = current.website.trim();
    const website = rawWebsite ? normalizeHttpsWebsite(rawWebsite) : "";
    const rawPortfolioWebsite = current.portfolioWebsite.trim();
    const portfolioWebsite = rawPortfolioWebsite
      ? normalizeHttpsWebsite(rawPortfolioWebsite)
      : "";
    const description = current.description.trim();
    if (
      companyName.length > 120 ||
      description.length > 2000 ||
      rawWebsite.length > 512 ||
      rawPortfolioWebsite.length > 512
    ) {
      setSaveMessage("Could not save: keep the company name to 120 characters, websites to 512, and description to 2,000 or fewer.");
      return;
    }
    if ((rawWebsite && !website) || (rawPortfolioWebsite && !portfolioWebsite)) {
      setSaveMessage("Could not save: enter valid HTTPS company and portfolio websites.");
      return;
    }
    if (
      !Number.isInteger(current.dailyLimit) ||
      current.dailyLimit < 1 ||
      current.dailyLimit > 10000 ||
      !Number.isInteger(current.batchSize) ||
      current.batchSize < 1 ||
      current.batchSize > 1000
    ) {
      setSaveMessage("Could not save: use whole numbers within the displayed sending limits.");
      return;
    }
    if (!isValidDailySendingTimes(current.defaultSendingTimes)) {
      setSendingTimeError("Choose 1–10 valid, unique daily sending times.");
      setSaveMessage("Could not save: review the daily sending times.");
      return;
    }
    setIsSaving(true);
    setSaveMessage("");
    try {
      const settingsToSave = {
        ...current,
        companyName,
        website: website || "",
        portfolioWebsite: portfolioWebsite || "",
        description,
      };
      await saveOwnerSettings(settingsToSave);
      setStoredSettings(settingsToSave);
      setDraft(null);
      setSaveMessage("Settings saved to the workspace.");
      await onRecordActivity("Workspace settings updated", "Updated sender identity, sending defaults, or notifications.");
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : "Could not save settings.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderWorkspaceSaveAction = () => (
    <div className="mt-5 flex flex-col gap-3 border-t border-purple-100 pt-4 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => void saveSettings()}
        disabled={
          !settingsReady ||
          Boolean(settingsLoadError) ||
          !hasWorkspaceSettingsChanges ||
          isSaving ||
          isSavingCompanyProfile
        }
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
      >
        <Check className="h-4 w-4" /> {isSaving ? "Saving..." : "Save workspace settings"}
      </button>
      {saveMessage && (
        <p
          role={saveMessage.startsWith("Could not") ? "alert" : "status"}
          className={`text-sm font-medium ${
            saveMessage.startsWith("Could not") ? "text-red-600" : "text-emerald-700"
          }`}
        >
          {saveMessage}
        </p>
      )}
    </div>
  );

  const sendingTimes = currentSettings.defaultSendingTimes.split(",").map((time) => time.trim());
  const updateSendingTime = (index: number, value: string) => {
    const nextTimes = [...sendingTimes];
    nextTimes[index] = value;
    update("defaultSendingTimes", nextTimes.join(", "));
    setSendingTimeError("");
  };
  const isSendingTimeTaken = (index: number, time: string) => {
    const normalizedTime = toTimeInputValue(time);
    return Boolean(normalizedTime) && sendingTimes.some(
      (currentTime, currentIndex) =>
        currentIndex !== index &&
        toTimeInputValue(currentTime) === normalizedTime
    );
  };
  const getSendingTimeDraftError = (draft: SendingTimeEditDraft) => {
    if (!/^\d{1,2}$/.test(draft.hour) || Number(draft.hour) < 1 || Number(draft.hour) > 12) {
      return "Hour must be between 1 and 12.";
    }
    if (!/^\d{1,2}$/.test(draft.minute) || Number(draft.minute) < 0 || Number(draft.minute) > 59) {
      return "Minute must be between 0 and 59.";
    }
    const time = `${Number(draft.hour)}:${draft.minute.padStart(2, "0")} ${draft.period}`;
    return isSendingTimeTaken(draft.index, time)
      ? "Each daily sending time must be different."
      : "";
  };
  const updateSendingTimeDraft = (
    field: "hour" | "minute",
    rawValue: string
  ) => {
    if (!sendingTimeEditDraft) return;
    const value = rawValue.replace(/\D/g, "").slice(0, 2);
    const nextDraft = { ...sendingTimeEditDraft, [field]: value };
    setSendingTimeEditDraft(nextDraft);
    setSendingTimeError(getSendingTimeDraftError(nextDraft));
  };
  const updateSendingTimePeriod = (period: "AM" | "PM") => {
    if (!sendingTimeEditDraft) return;
    const nextDraft = { ...sendingTimeEditDraft, period };
    setSendingTimeEditDraft(nextDraft);
    setSendingTimeError(getSendingTimeDraftError(nextDraft));
  };
  const selectSendingTimePart = (field: "hour" | "minute", value: string) => {
    if (!sendingTimeEditDraft) return false;
    const nextDraft = {
      ...sendingTimeEditDraft,
      [field]: field === "hour" ? String(Number(value)) : value,
    };
    const error = getSendingTimeDraftError(nextDraft);
    if (error === "Each daily sending time must be different.") {
      setSendingTimeError(error);
      return false;
    }
    setSendingTimeEditDraft(nextDraft);
    setSendingTimeError(error);
    return true;
  };
  const commitSendingTimeDraft = () => {
    if (!sendingTimeEditDraft) return;
    const error = getSendingTimeDraftError(sendingTimeEditDraft);
    if (error) {
      setSendingTimeError(error);
      return;
    }
    const nextTimes = [...sendingTimes];
    nextTimes[sendingTimeEditDraft.index] =
      `${Number(sendingTimeEditDraft.hour)}:${sendingTimeEditDraft.minute.padStart(2, "0")} ${sendingTimeEditDraft.period}`;
    update("defaultSendingTimes", nextTimes.join(", "));
    setSendingTimeError("");
    setOpenSendingTimeIndex(null);
    setSendingTimeEditDraft(null);
  };
  const handleBlurSendingTime = (index: number) => {
    const time = sendingTimes[index];
    const validTime = toTimeInputValue(time);
    if (!validTime) {
      if (time) setSendingTimeError("Enter a valid time or choose one from the picker.");
      return;
    }
    if (isSendingTimeTaken(index, validTime)) {
      setSendingTimeError("Each daily sending time must be different.");
      return;
    }

    const nextTimes = [...sendingTimes];
    nextTimes[index] = toDisplayTime(validTime);
    update("defaultSendingTimes", nextTimes.join(", "));
    setSendingTimeError("");
  };
  const handleOpenSendingTimePicker = (
    index: number,
    button: HTMLElement
  ) => {
    const buttonRect = button.getBoundingClientRect();
    const timeParts = getTimeParts(sendingTimes[index] ?? "");
    const margin = 8;

    if (window.matchMedia("(min-width: 640px)").matches) {
      const spaceAbove = Math.max(0, buttonRect.top - margin);
      const spaceBelow = Math.max(0, window.innerHeight - buttonRect.bottom - margin);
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

    setSendingTimeEditDraft({
      index,
      hour: String(timeParts.hour),
      minute: timeParts.minute,
      period: timeParts.period,
    });
    setOpenSendingTimeIndex(index);
  };
  const addSendingTime = () => {
    if (sendingTimes.length >= 10) return;
    const usedTimes = new Set(sendingTimes.map(toTimeInputValue));
    const nextTime = Array.from({ length: 24 }, (_, index) =>
      `${String((9 + index) % 24).padStart(2, "0")}:00`
    ).find((time) => !usedTimes.has(time));
    if (!nextTime) return;
    update("defaultSendingTimes", [...sendingTimes, toDisplayTime(nextTime)].join(", "));
    setSendingTimeError("");
  };
  const removeSendingTime = (index: number) => {
    if (sendingTimes.length <= 1) return;
    update(
      "defaultSendingTimes",
      sendingTimes.filter((_, timeIndex) => timeIndex !== index).join(", ")
    );
    setOpenSendingTimeIndex(null);
    setSendingTimeError("");
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">Owner workspace</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">Settings</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-purple-200">
              Manage company details, sender identity, outreach defaults, and notifications.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-purple-100">
            <Settings2 className="h-3.5 w-3.5" /> Workspace controls
          </span>
        </div>
      </header>

      {settingsLoadError && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {settingsLoadError}
        </p>
      )}

      <div className="space-y-3">
        <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
          <button
            type="button"
            aria-expanded={openSection === "company"}
            onClick={() => setOpenSection((current) => current === "company" ? null : "company")}
            className="flex min-h-[76px] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-purple-50 sm:p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Building2 className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#14092A]">Company & workspace</span>
              <span className="mt-0.5 block truncate text-xs text-[#64748B]">Set the shared company identity and Employee Campaign defaults.</span>
            </span>
            <span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">Workspace</span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${openSection === "company" ? "rotate-180" : ""}`} />
          </button>
          {openSection === "company" && <div id="owner-settings-company" className="border-t border-purple-100 p-4 sm:p-6">
            <div className="space-y-4">
            <label className="block text-sm font-semibold text-[#14092A]">
              Company name
              <input maxLength={120} value={currentSettings.companyName} onChange={(event) => update("companyName", event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-semibold text-[#14092A]">
              Company website
              <input type="url" maxLength={512} value={currentSettings.website} onChange={(event) => update("website", event.target.value)} placeholder="https://yourcompany.com" className={inputClass} />
            </label>
            <label className="block text-sm font-semibold text-[#14092A]">
              Company portfolio website
              <input type="url" maxLength={512} value={currentSettings.portfolioWebsite} onChange={(event) => update("portfolioWebsite", event.target.value)} placeholder="https://portfolio.yourcompany.com" className={inputClass} />
            </label>
            <section className={`rounded-2xl border p-3.5 sm:p-4 ${
              isDarkTheme
                ? "border-[#3A2D4D] bg-[#21182D]"
                : "border-purple-200 bg-gradient-to-br from-purple-50/80 to-white"
            }`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#6D28D9]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#14092A]">Company profile attachments</h3>
                    <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-[#64748B]">
                      Shared Owner files are the source for Employee Campaign defaults and AI-generated descriptions. Employees can customize copies privately.
                    </p>
                  </div>
                </div>
                <label className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B18E6] ${companyProfilesLoading || companyProfileBusy || !companyProfilesAvailable || companyProfiles.length >= MAX_COMPANY_PROFILE_ATTACHMENTS ? "pointer-events-none opacity-50" : ""}`}>
                  <Plus className="h-3.5 w-3.5" />
                  {companyProfilesLoading ? "Loading..." : companyProfileBusy ? "Working..." : "Add attachment"}
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    disabled={companyProfilesLoading || companyProfileBusy || !companyProfilesAvailable || companyProfiles.length >= MAX_COMPANY_PROFILE_ATTACHMENTS}
                    onChange={handleUploadCompanyProfile}
                    className="sr-only"
                  />
                </label>
              </div>
              {!companyProfilesAvailable && (
                <p role="alert" className="mt-3 text-xs font-medium text-amber-800">
                  Run <code>supabase/company-profile-attachments.sql</code>, then <code>supabase/company-profile-scopes.sql</code> in Supabase to enable Owner defaults and employee preset copies.
                </p>
              )}
              {companyProfilesMessage && (
                <p
                  role={companyProfilesAvailable ? "status" : "alert"}
                  className={`mt-3 text-xs ${companyProfilesAvailable ? "text-[#64748B]" : "font-medium text-red-700"}`}
                >
                  {companyProfilesMessage}
                </p>
              )}
              {companyProfilesAvailable && (
                <p className="mt-2 text-[10px] text-[#64748B]">
                  PDF, JPG, or PNG · up to {MAX_COMPANY_PROFILE_ATTACHMENTS} files, 5 MB each and 10 MB combined. Existing drafts are not changed when files are added or removed.
                </p>
              )}
              {companyProfiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {companyProfiles.map((profile) => (
                    <li
                      key={profile.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-100 bg-white/90 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#14092A]">{profile.fileName}</p>
                          <p className="text-[10px] text-[#64748B]">
                            {Math.max(1, Math.ceil(profile.fileSize / 1024))} KB · {profile.contentType === "application/pdf" ? "PDF" : "Image"} · Owner default
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <a
                          href={`/api/lead-discovery/settings/profile?scope=owner&id=${encodeURIComponent(profile.id)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-8 items-center rounded-lg border border-purple-200 bg-white px-2.5 text-[11px] font-semibold text-[#5B18E6] hover:bg-purple-50"
                        >
                          Preview
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleRemoveCompanyProfile(profile)}
                          disabled={companyProfileBusy}
                          aria-label={`Remove ${profile.fileName}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="owner-company-description" className="text-sm font-semibold text-[#14092A]">
                  Company description
                </label>
                <button
                  type="button"
                  onClick={() => void handleGenerateCompanyDescription()}
                  disabled={
                    descriptionGenerating ||
                    companyProfilesLoading ||
                    !companyProfilesAvailable ||
                    companyProfiles.length === 0
                  }
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#5B18E6] transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                  title={companyProfiles.length === 0 ? "Add a company profile attachment first." : undefined}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {descriptionGenerating ? "Generating..." : "Generate with AI"}
                </button>
              </div>
              <textarea
                id="owner-company-description"
                rows={6}
                maxLength={2000}
                value={currentSettings.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder="A short description of your company"
                className={`${inputClass} min-h-36 resize-y`}
              />
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                AI uses the Owner profile attachments through the configured Gemini service. Review its suggestion before applying; it is not saved until you save the company profile.
              </p>
              {descriptionGenerationError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                  {descriptionGenerationError}
                </p>
              )}
              {descriptionSuggestion && (
                <div className="mt-3 rounded-xl border border-purple-200 bg-white p-3.5">
                  <p className="text-xs font-semibold text-[#14092A]">AI suggestion — review for accuracy</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#475569]">
                    {descriptionSuggestion}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        update("description", descriptionSuggestion);
                        setDescriptionSuggestion("");
                        setDescriptionGenerationError("");
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white hover:bg-[#5B18E6]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Use description
                    </button>
                    <button
                      type="button"
                      onClick={() => setDescriptionSuggestion("")}
                      className="inline-flex min-h-9 items-center rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#64748B] hover:bg-purple-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
            </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSaveCompanyProfile()}
                disabled={
                  !settingsReady ||
                  Boolean(settingsLoadError) ||
                  !hasCompanyProfileChanges ||
                  isSavingCompanyProfile ||
                  isSaving
                }
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {isSavingCompanyProfile ? "Saving..." : "Save company profile"}
              </button>
              {companyProfileSaveMessage && (
                <p
                  role={companyProfileSaveMessage.startsWith("Could not") ? "alert" : "status"}
                  className={`text-xs font-medium ${companyProfileSaveMessage.startsWith("Could not") ? "text-red-600" : "text-emerald-700"}`}
                >
                  {companyProfileSaveMessage}
                </p>
              )}
              <p className="text-[10px] text-[#64748B]">
                Attachment additions and removals save immediately.
              </p>
            </div>
          </div>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
          <button
            type="button"
            aria-expanded={openSection === "senderIdentity"}
            onClick={() =>
              setOpenSection((current) =>
                current === "senderIdentity" ? null : "senderIdentity"
              )
            }
            className="flex min-h-[76px] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-purple-50 sm:p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
              <Mail className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#14092A]">
                Sender identity &amp; domain
              </span>
              <span className="mt-0.5 block truncate text-xs text-[#64748B]">
                Set the name, email, and domain shown on outgoing messages.
              </span>
            </span>
            <span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">
              Owner
            </span>
            <ChevronDown
              className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${
                openSection === "senderIdentity" ? "rotate-180" : ""
              }`}
            />
          </button>
          {openSection === "senderIdentity" && (
            <div
              id="owner-settings-sender-identity"
              className="border-t border-purple-100 p-4 sm:p-6"
            >
              <div className="mb-4 flex flex-wrap gap-2">
                {["SPF Verified", "DKIM Verified", "Unsubscribe Link Active"].map(
                  (badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {badge}
                    </span>
                  )
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="block text-sm font-semibold text-[#14092A]">
                  Sender name
                  <input
                    value={currentSettings.senderName}
                    onChange={(event) => update("senderName", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block text-sm font-semibold text-[#14092A]">
                  Sender email
                  <input
                    type="email"
                    value={currentSettings.sendingAddress}
                    onChange={(event) =>
                      update("sendingAddress", event.target.value)
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block text-sm font-semibold text-[#14092A]">
                  Sending domain
                  <input
                    value={currentSettings.sendingDomain}
                    onChange={(event) =>
                      update("sendingDomain", event.target.value)
                    }
                    className={inputClass}
                  />
                </label>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-[#64748B]">
                <Globe className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                Provider API credentials are managed in System Admin.
              </p>
              {renderWorkspaceSaveAction()}
            </div>
          )}
        </section>

        <section className={`relative rounded-2xl border border-purple-100 bg-white shadow-sm ${openSection === "defaults" && openSendingTimeIndex !== null ? "z-50 overflow-visible" : "overflow-hidden"}`}>
          <button
            type="button"
            aria-expanded={openSection === "defaults"}
            onClick={() => setOpenSection((current) => current === "defaults" ? null : "defaults")}
            className="flex min-h-[76px] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-purple-50 sm:p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Send className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#14092A]">Campaign & sending defaults</span>
              <span className="mt-0.5 block truncate text-xs text-[#64748B]">Choose practical defaults for planning your outreach.</span>
            </span>
            <span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">Sending</span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${openSection === "defaults" ? "rotate-180" : ""}`} />
          </button>
          {openSection === "defaults" && <div id="owner-settings-defaults" className="border-t border-purple-100 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-[#14092A]">
              Daily sending limit
              <input type="number" min={1} max={10000} step={1} value={currentSettings.dailyLimit} onChange={(event) => update("dailyLimit", Number(event.target.value))} className={inputClass} />
            </label>
            <label className="text-sm font-semibold text-[#14092A]">
              Contacts per batch
              <input type="number" min={1} max={1000} step={1} value={currentSettings.batchSize} onChange={(event) => update("batchSize", Number(event.target.value))} className={inputClass} />
            </label>
            <div className="sm:col-span-2">
              <p className="text-sm font-semibold text-[#14092A]">Default Daily Sending Times</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {sendingTimes.map((time, index) => {
                  const timeParts = getTimeParts(time);
                  const pickerOpen = openSendingTimeIndex === index;
                  const timeDraft = sendingTimeEditDraft?.index === index
                    ? sendingTimeEditDraft
                    : {
                        index,
                        hour: String(timeParts.hour),
                        minute: timeParts.minute,
                        period: timeParts.period,
                      };
                  const draftError = getSendingTimeDraftError(timeDraft);
                  const validDraftNumbers =
                    /^\d{1,2}$/.test(timeDraft.hour) &&
                    Number(timeDraft.hour) >= 1 &&
                    Number(timeDraft.hour) <= 12 &&
                    /^\d{1,2}$/.test(timeDraft.minute) &&
                    Number(timeDraft.minute) >= 0 &&
                    Number(timeDraft.minute) <= 59;
                  return (
                    <div
                      key={`owner-sending-time-${index}`}
                      data-owner-sending-time-picker={index}
                      className={`relative w-full sm:w-40 ${pickerOpen ? "z-40" : ""}`}
                    >
                      <div className="flex min-h-12 items-center rounded-xl border border-purple-200 bg-white focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-purple-500/20">
                        <input
                          type="text"
                          value={time}
                          onChange={(event) => updateSendingTime(index, event.target.value)}
                          onBlur={() => handleBlurSendingTime(index)}
                          placeholder="9:00 AM"
                          aria-label={`Default daily sending time ${index + 1}`}
                          aria-invalid={Boolean(
                            sendingTimeError &&
                              (!toTimeInputValue(time) || isSendingTimeTaken(index, time))
                          )}
                          className="min-h-12 min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3 text-sm font-semibold text-[#14092A] outline-none focus:ring-0"
                        />
                        <button
                          type="button"
                          onClick={(event) => {
                            if (pickerOpen) {
                              setOpenSendingTimeIndex(null);
                              setSendingTimeEditDraft(null);
                            } else {
                              handleOpenSendingTimePicker(index, event.currentTarget);
                            }
                          }}
                          aria-label={`Choose default daily sending time ${index + 1}`}
                          aria-haspopup="dialog"
                          aria-expanded={pickerOpen}
                          aria-controls={`owner-default-time-picker-${index}`}
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-r-xl text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                        >
                          <Clock3 className="h-4 w-4" />
                        </button>
                        {sendingTimes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSendingTime(index)}
                            aria-label={`Remove default daily sending time ${index + 1}`}
                            className="flex h-12 w-10 shrink-0 items-center justify-center rounded-r-xl text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {pickerOpen && (
                        <div
                          id={`owner-default-time-picker-${index}`}
                          role="dialog"
                          aria-label={`Choose default daily sending time ${index + 1}`}
                          style={{ maxHeight: `${sendingTimePickerMaxHeight}px` }}
                          className={`owner-portal-dialog fixed inset-x-3 bottom-[4.75rem] z-[70] mx-auto w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-purple-100 bg-white p-3.5 shadow-[0_16px_44px_rgba(20,9,42,0.2)] sm:absolute sm:inset-x-auto sm:left-0 sm:mx-0 sm:w-64 ${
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
                              <div aria-live="polite" className="mt-0.5 flex items-center gap-1 text-lg font-bold leading-tight text-[#14092A]">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  maxLength={2}
                                  value={timeDraft.hour}
                                  onChange={(event) => updateSendingTimeDraft("hour", event.target.value)}
                                  aria-label="Hour, 1 to 12"
                                  aria-invalid={Boolean(pickerOpen && (!/^\d{1,2}$/.test(timeDraft.hour) || Number(timeDraft.hour) < 1 || Number(timeDraft.hour) > 12))}
                                  className="w-10 rounded-md border border-purple-200 bg-white px-1 py-0.5 text-center text-lg font-bold text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20"
                                />
                                <span>:</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  maxLength={2}
                                  value={timeDraft.minute}
                                  onChange={(event) => updateSendingTimeDraft("minute", event.target.value)}
                                  aria-label="Minute, 0 to 59"
                                  aria-invalid={Boolean(pickerOpen && (!/^\d{1,2}$/.test(timeDraft.minute) || Number(timeDraft.minute) < 0 || Number(timeDraft.minute) > 59))}
                                  className="w-10 rounded-md border border-purple-200 bg-white px-1 py-0.5 text-center text-lg font-bold text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20"
                                />
                                <span>{timeDraft.period}</span>
                              </div>
                            </div>
                            <Clock3 className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                          </div>
                          <div className="mt-2.5">
                            <div className="grid grid-cols-2 gap-2.5">
                              <TimeWheelColumn
                                label="Hour"
                                values={HOUR_VALUES}
                                value={validDraftNumbers
                                  ? String(Number(timeDraft.hour)).padStart(2, "0")
                                  : String(timeParts.hour).padStart(2, "0")}
                                onChange={(hour) => selectSendingTimePart("hour", hour)}
                              />
                              <TimeWheelColumn
                                label="Minute"
                                values={MINUTE_VALUES}
                                value={validDraftNumbers
                                  ? timeDraft.minute.padStart(2, "0")
                                  : timeParts.minute}
                                onChange={(minute) => selectSendingTimePart("minute", minute)}
                              />
                            </div>
                          </div>
                          <div className="mt-2.5">
                            <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                              Period
                            </p>
                            <div role="group" aria-label="Period" className="grid grid-cols-2 gap-1 rounded-xl bg-purple-50 p-1">
                              {(["AM", "PM"] as const).map((period) => {
                                const periodTime = validDraftNumbers
                                  ? `${Number(timeDraft.hour)}:${timeDraft.minute.padStart(2, "0")} ${period}`
                                  : "";
                                const unavailable = Boolean(periodTime) && isSendingTimeTaken(index, periodTime);
                                return (
                                  <button
                                    key={period}
                                    type="button"
                                    disabled={unavailable}
                                    aria-pressed={timeDraft.period === period}
                                    aria-label={`${period}${unavailable ? ", already used" : ""}`}
                                    onClick={() => updateSendingTimePeriod(period)}
                                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                      timeDraft.period === period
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
                          {(sendingTimeError || draftError) && (
                            <p role="alert" className="mt-2 text-center text-xs text-red-600">
                              {sendingTimeError || draftError}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={commitSendingTimeDraft}
                            disabled={Boolean(draftError)}
                            className="mt-3 w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
                  onClick={addSendingTime}
                  disabled={sendingTimes.length >= 10}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/60 px-3 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50"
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
          </div>
          <p className="mt-4 rounded-xl bg-purple-50 p-3 text-xs leading-relaxed text-[#64748B]">
            Employee Campaign uses these times for its initial schedule when no schedule has been saved yet. Saved campaign schedules and presets stay unchanged; the daily and batch values here do not change sending-provider limits.
          </p>
          {renderWorkspaceSaveAction()}
          </div>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
          <button
            type="button"
            aria-expanded={openSection === "notifications"}
            onClick={() => setOpenSection((current) => current === "notifications" ? null : "notifications")}
            className="flex min-h-[76px] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-purple-50 sm:p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Bell className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#14092A]">Notifications</span>
              <span className="mt-0.5 block truncate text-xs text-[#64748B]">Choose which workspace updates you want highlighted.</span>
            </span>
            <span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">Alerts</span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${openSection === "notifications" ? "rotate-180" : ""}`} />
          </button>
          {openSection === "notifications" && <div id="owner-settings-notifications" className="border-t border-purple-100 p-4 sm:p-6">
          <div className="space-y-3">
            {([
              { key: "campaignAlerts", label: "Campaign updates", description: "Changes to campaign status and review." },
              { key: "sendingAlerts", label: "Sending activity", description: "Batch progress and delivery issues." },
              { key: "teamAlerts", label: "Team activity", description: "Member invites and workspace access changes." },
            ] as const).map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14092A]">{item.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">{item.description}</p>
                </div>
                <SettingToggle checked={currentSettings[item.key]} onChange={(value) => update(item.key, value)} label={item.label} />
              </div>
            ))}
          </div>
          {renderWorkspaceSaveAction()}
          </div>}
        </section>

      </div>
    </div>
  );
}
