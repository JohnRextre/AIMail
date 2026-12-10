"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Bell,
  Info,
  MailCheck,
  Moon,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Users,
} from "lucide-react";
import { useOwnerTheme } from "../DashboardShell";

interface AdminNotificationSettings {
  providerAlerts: boolean;
  sendingRuleAlerts: boolean;
  teamAccessAlerts: boolean;
  suppressionAlerts: boolean;
}

const STORAGE_KEY = "aemail-admin-notification-settings";
const SETTINGS_CHANGE_EVENT = "aemail-admin-notification-settings-change";
const STORAGE_UNAVAILABLE = "__storage-unavailable__";

const DEFAULT_SETTINGS: AdminNotificationSettings = {
  providerAlerts: true,
  sendingRuleAlerts: true,
  teamAccessAlerts: true,
  suppressionAlerts: true,
};

const NOTIFICATION_ITEMS: {
  key: keyof AdminNotificationSettings;
  label: string;
  description: string;
  icon: typeof Bell;
}[] = [
  {
    key: "providerAlerts",
    label: "Provider status",
    description: "AI and email service connection updates.",
    icon: MailCheck,
  },
  {
    key: "sendingRuleAlerts",
    label: "Sending rule changes",
    description: "Updates to batch size and daily sending limits.",
    icon: SlidersHorizontal,
  },
  {
    key: "teamAccessAlerts",
    label: "Team access activity",
    description: "Invitations, role changes, and account status updates.",
    icon: Users,
  },
  {
    key: "suppressionAlerts",
    label: "Suppression list activity",
    description: "New opt-outs, bounces, and blocked contacts.",
    icon: ShieldCheck,
  },
];

function isAdminNotificationSettings(
  value: unknown
): value is AdminNotificationSettings {
  if (!value || typeof value !== "object") return false;
  const settings = value as Record<string, unknown>;
  return (
    typeof settings.providerAlerts === "boolean" &&
    typeof settings.sendingRuleAlerts === "boolean" &&
    typeof settings.teamAccessAlerts === "boolean" &&
    typeof settings.suppressionAlerts === "boolean"
  );
}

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

export function AdminSettingsTab() {
  const [draft, setDraft] = useState<AdminNotificationSettings | null>(null);
  const [saveMessage, setSaveMessage] = useState("");
  const { isDarkTheme, toggleTheme } = useOwnerTheme();
  const snapshot = useSyncExternalStore(
    subscribeToSettings,
    getSettingsSnapshot,
    getSettingsServerSnapshot
  );
  let settingsLoadError = "";
  let storedSettings = DEFAULT_SETTINGS;
  if (snapshot === STORAGE_UNAVAILABLE) {
    settingsLoadError = "Saved preferences could not be loaded from this browser.";
  } else if (snapshot) {
    try {
      const parsed: unknown = JSON.parse(snapshot);
      if (isAdminNotificationSettings(parsed)) storedSettings = parsed;
      else settingsLoadError = "Saved preferences could not be read. Review them before saving.";
    } catch {
      settingsLoadError = "Saved preferences could not be read. Review them before saving.";
    }
  }
  const settings = draft ?? storedSettings;

  const updateSetting = (
    key: keyof AdminNotificationSettings,
    value: boolean
  ) => {
    setDraft((current) => ({ ...(current ?? settings), [key]: value }));
    setSaveMessage("");
  };

  const saveSettings = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      window.dispatchEvent(new Event(SETTINGS_CHANGE_EVENT));
      setDraft(null);
      setSaveMessage("Notification preferences saved on this browser.");
    } catch {
      setSaveMessage("Could not save preferences. Check browser storage permissions.");
    }
  };

  return (
    <div className="space-y-5">
      <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
            <Settings2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                Admin workspace
              </p>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2 py-1 text-[10px] font-semibold text-white sm:px-3 sm:py-1.5 sm:text-xs">
                <Bell className="h-3.5 w-3.5 text-purple-200" />
                Preferences
              </span>
            </div>
            <h2 className="text-lg font-bold sm:text-xl">Settings</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
              Manage admin notifications and appearance.
            </p>
          </div>
        </div>
      </header>

      {settingsLoadError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {settingsLoadError}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div
          className={`flex items-center gap-3 border-b border-purple-100 p-4 sm:px-5 ${
            isDarkTheme ? "bg-purple-50/50" : "bg-purple-50/60"
          }`}
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isDarkTheme
                ? "bg-[#3A2A4D] text-purple-300"
                : "bg-purple-100 text-[#6D28D9]"
            }`}
          >
            <Bell className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#14092A]">Notifications</h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Choose which system updates you want highlighted.
            </p>
          </div>
        </div>
        <div className="space-y-3 p-4 sm:p-5">
          {NOTIFICATION_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#14092A]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                      {item.description}
                    </p>
                  </div>
                </div>
                <SettingToggle
                  checked={settings[item.key]}
                  onChange={(value) => updateSetting(item.key, value)}
                  label={item.label}
                />
              </div>
            );
          })}
          <p className="flex items-start gap-2 rounded-xl bg-purple-50 p-3 text-xs leading-relaxed text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
            These preferences are saved in this browser. Notification delivery
            is not connected yet.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
            {isDarkTheme ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#14092A]">Appearance</h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {isDarkTheme ? "Dark mode is on." : "Light mode is on."} Theme
              preference is saved automatically.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="min-h-10 shrink-0 rounded-xl border border-purple-200 bg-white px-4 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
        >
          Switch to {isDarkTheme ? "light" : "dark"} mode
        </button>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={saveSettings}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
        >
          Save notification settings
        </button>
        {saveMessage && (
          <p
            role={saveMessage.startsWith("Could not") ? "alert" : "status"}
            className={`text-xs font-medium ${
              saveMessage.startsWith("Could not")
                ? "text-red-600"
                : "text-emerald-700"
            }`}
          >
            {saveMessage}
          </p>
        )}
      </div>
    </div>
  );
}
