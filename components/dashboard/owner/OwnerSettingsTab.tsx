"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Globe,
  Mail,
  Moon,
  Send,
  Settings2,
  Sun,
  Users,
  UserRound,
} from "lucide-react";
import { useOwnerTheme } from "../DashboardShell";
import { OwnerSelect } from "./OwnerSelect";

interface OwnerSettings {
  companyName: string;
  website: string;
  description: string;
  senderName: string;
  sendingAddress: string;
  sendingDomain: string;
  dailyLimit: number;
  batchSize: number;
  sendingWindow: string;
  campaignAlerts: boolean;
  sendingAlerts: boolean;
  teamAlerts: boolean;
}

type StoredOwnerSettings = Omit<
  OwnerSettings,
  "senderName" | "sendingDomain"
> &
  Partial<Pick<OwnerSettings, "senderName" | "sendingDomain">>;

const STORAGE_KEY = "aemail-owner-settings";
const SETTINGS_CHANGE_EVENT = "aemail-owner-settings-change";
const STORAGE_UNAVAILABLE = "__storage-unavailable__";

const DEFAULT_SETTINGS: OwnerSettings = {
  companyName: "FSudoLab",
  website: "",
  description: "",
  senderName: "FSudoLab Team",
  sendingAddress: "hello@fsudolab.com",
  sendingDomain: "fsudolab.com",
  dailyLimit: 100,
  batchSize: 25,
  sendingWindow: "9:00 AM – 5:00 PM",
  campaignAlerts: true,
  sendingAlerts: true,
  teamAlerts: true,
};

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-2.5 text-sm font-normal text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15";

function subscribeToSettings(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SETTINGS_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SETTINGS_CHANGE_EVENT, onChange);
  };
}

function getSettingsSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return STORAGE_UNAVAILABLE;
  }
}

function getSettingsServerSnapshot() {
  return "";
}

function isOwnerSettings(value: unknown): value is StoredOwnerSettings {
  if (!value || typeof value !== "object") return false;
  const settings = value as Record<string, unknown>;
  return (
    typeof settings.companyName === "string" &&
    typeof settings.website === "string" &&
    typeof settings.description === "string" &&
    typeof settings.sendingAddress === "string" &&
    (settings.senderName === undefined ||
      typeof settings.senderName === "string") &&
    (settings.sendingDomain === undefined ||
      typeof settings.sendingDomain === "string") &&
    typeof settings.dailyLimit === "number" &&
    Number.isInteger(settings.dailyLimit) &&
    settings.dailyLimit >= 1 &&
    settings.dailyLimit <= 10000 &&
    typeof settings.batchSize === "number" &&
    Number.isInteger(settings.batchSize) &&
    settings.batchSize >= 1 &&
    settings.batchSize <= 1000 &&
    typeof settings.sendingWindow === "string" &&
    typeof settings.campaignAlerts === "boolean" &&
    typeof settings.sendingAlerts === "boolean" &&
    typeof settings.teamAlerts === "boolean"
  );
}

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
  onOpenProfile,
  onOpenTeam,
  onOpenCampaigns,
}: {
  onOpenProfile: () => void;
  onOpenTeam: () => void;
  onOpenCampaigns: () => void;
}) {
  const [draft, setDraft] = useState<OwnerSettings | null>(null);
  const [saveMessage, setSaveMessage] = useState("");
  const [openSection, setOpenSection] = useState<
    | "company"
    | "senderIdentity"
    | "defaults"
    | "notifications"
    | "appearance"
    | null
  >(null);
  const snapshot = useSyncExternalStore(
    subscribeToSettings,
    getSettingsSnapshot,
    getSettingsServerSnapshot
  );
  const { isDarkTheme, toggleTheme } = useOwnerTheme();
  let settingsLoadError = "";
  let storedSettings = DEFAULT_SETTINGS;
  if (snapshot === STORAGE_UNAVAILABLE) {
    settingsLoadError = "Saved settings could not be loaded from this browser.";
  } else if (snapshot) {
    try {
      const parsed: unknown = JSON.parse(snapshot);
      if (isOwnerSettings(parsed)) {
        storedSettings = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          senderName: parsed.senderName ?? DEFAULT_SETTINGS.senderName,
          sendingDomain: parsed.sendingDomain ?? DEFAULT_SETTINGS.sendingDomain,
        };
      } else {
        settingsLoadError =
          "Saved settings could not be read. Review the defaults before saving.";
      }
    } catch {
      settingsLoadError = "Saved settings could not be read. Review the defaults before saving.";
    }
  }
  const currentSettings = draft ?? storedSettings;

  const update = <K extends keyof OwnerSettings>(
    key: K,
    value: OwnerSettings[K]
  ) => {
    setDraft((current) => ({ ...(current ?? currentSettings), [key]: value }));
    setSaveMessage("");
  };

  const saveSettings = () => {
    const current = draft ?? currentSettings;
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
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      window.dispatchEvent(new Event(SETTINGS_CHANGE_EVENT));
      setDraft(null);
      setSaveMessage("Settings saved on this browser.");
    } catch {
      setSaveMessage("Could not save settings. Check browser storage permissions.");
    }
  };

  const quickLinks = [
    { label: "Campaigns", detail: "Review your outreach", icon: Send, onClick: onOpenCampaigns },
    { label: "Team & Invites", detail: "Manage workspace members", icon: Users, onClick: onOpenTeam },
    { label: "My Profile", detail: "Update owner account details", icon: UserRound, onClick: onOpenProfile },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">Owner workspace</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">Settings</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-purple-200">
              Manage company details, sender identity, outreach defaults, notifications, and account preferences.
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
              <span className="mt-0.5 block truncate text-xs text-[#64748B]">Keep the company identity used across your workspace.</span>
            </span>
            <span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">Workspace</span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${openSection === "company" ? "rotate-180" : ""}`} />
          </button>
          {openSection === "company" && <div id="owner-settings-company" className="border-t border-purple-100 p-4 sm:p-6">
            <div className="space-y-4">
            <label className="block text-sm font-semibold text-[#14092A]">
              Company name
              <input value={currentSettings.companyName} onChange={(event) => update("companyName", event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-semibold text-[#14092A]">
              Company website
              <input type="url" value={currentSettings.website} onChange={(event) => update("website", event.target.value)} placeholder="https://yourcompany.com" className={inputClass} />
            </label>
            <label className="block text-sm font-semibold text-[#14092A]">
              Company description
              <textarea rows={3} value={currentSettings.description} onChange={(event) => update("description", event.target.value)} placeholder="A short description of your company" className={`${inputClass} resize-y`} />
            </label>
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
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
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
            <label className="text-sm font-semibold text-[#14092A] sm:col-span-2">
              Preferred sending window
              <OwnerSelect<string>
                value={currentSettings.sendingWindow}
                options={[
                  { value: "9:00 AM – 5:00 PM", label: "9:00 AM – 5:00 PM" },
                  { value: "8:00 AM – 4:00 PM", label: "8:00 AM – 4:00 PM" },
                  { value: "10:00 AM – 6:00 PM", label: "10:00 AM – 6:00 PM" },
                ]}
                onChange={(value) => update("sendingWindow", value)}
                ariaLabel="Preferred sending window"
                containerClassName="mt-1.5 w-full"
              />
            </label>
          </div>
          <p className="mt-4 rounded-xl bg-purple-50 p-3 text-xs leading-relaxed text-[#64748B]">
            These values are saved as workspace preferences. They do not change sending-provider limits.
          </p>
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
          </div>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
          <button
            type="button"
            aria-expanded={openSection === "appearance"}
            onClick={() => setOpenSection((current) => current === "appearance" ? null : "appearance")}
            className="flex min-h-[76px] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-purple-50 sm:p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">{isDarkTheme ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#14092A]">Appearance & account</span>
              <span className="mt-0.5 block truncate text-xs text-[#64748B]">Set your display preference or manage owner access.</span>
            </span>
            <span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">Preferences</span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${openSection === "appearance" ? "rotate-180" : ""}`} />
          </button>
          {openSection === "appearance" && <div id="owner-settings-appearance" className="border-t border-purple-100 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-4">
            <div className="flex min-w-0 items-start gap-3">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
              <div>
                <p className="text-sm font-semibold text-[#14092A]">{isDarkTheme ? "Dark appearance" : "Light appearance"}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">Your theme preference is saved automatically.</p>
              </div>
            </div>
            <button type="button" onClick={toggleTheme} className="min-h-10 shrink-0 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] transition hover:bg-purple-50">
              Switch to {isDarkTheme ? "light" : "dark"}
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.label} type="button" onClick={item.onClick} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors hover:bg-purple-50">
                  <Icon className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#14092A]">{item.label}</span>
                    <span className="block text-xs text-[#64748B]">{item.detail}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                </button>
              );
            })}
          </div>
          </div>}
        </section>
      </div>

      <div className="flex flex-col gap-3 border-t border-purple-100 pt-4 sm:flex-row sm:items-center">
        <button type="button" onClick={saveSettings} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90">
          <Check className="h-4 w-4" /> Save workspace settings
        </button>
        {saveMessage && <p role={saveMessage.startsWith("Could not") ? "alert" : "status"} className={`text-sm font-medium ${saveMessage.startsWith("Could not") ? "text-red-600" : "text-emerald-700"}`}>{saveMessage}</p>}
      </div>
    </div>
  );
}
