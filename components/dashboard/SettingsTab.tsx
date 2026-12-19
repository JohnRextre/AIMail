"use client";

import { useState } from "react";
import {
  Bell,
  ChevronDown,
  Edit3,
  Mail,
  Plus,
  Save,
  Send,
  SlidersHorizontal,
  Target,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { CampaignOptionManager } from "./CampaignOptionManager";
import type { AISettings, SavedEmailItem } from "./types";

interface SettingsTabProps {
  settings: AISettings;
  onUpdate: (settings: AISettings) => void;
  onSave: () => void;
  categories: string[];
  savedEmails: SavedEmailItem[];
  onUpdateCategories: (categories: string[]) => void;
}

type SectionKey = "campaign" | "preferences" | "categories" | "signoff" | "alerts";

const inputClass =
  "mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15";

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500/30 ${
        checked ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function SettingsTab({
  settings,
  onUpdate,
  onSave,
  categories,
  savedEmails,
  onUpdateCategories,
}: SettingsTabProps) {
  const [openSection, setOpenSection] = useState<SectionKey | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [signOffName, setSignOffName] = useState("FSudoLab Team");
  const [signOffTitle, setSignOffTitle] = useState("Email Outreach Team");
  const [contactLine, setContactLine] = useState("hello@fsudolab.com • Bulacan, Philippines");
  const [includeUnsubscribe, setIncludeUnsubscribe] = useState(true);
  const [alerts, setAlerts] = useState({ drafts: true, batches: true, bounces: true });

  const toggleSection = (section: SectionKey) =>
    setOpenSection((current) => current === section ? null : section);
  const categoryCount = (category: string) =>
    savedEmails.filter((email) => email.tag === category).length;

  const addCategory = () => {
    const value = newCategory.trim();
    if (!value || categories.some((category) => category.toLowerCase() === value.toLowerCase())) {
      return;
    }
    onUpdateCategories([...categories, value]);
    setNewCategory("");
  };

  const renameCategory = (category: string) => {
    const value = editingValue.trim();
    if (
      !value ||
      categories.some((item) => item !== category && item.toLowerCase() === value.toLowerCase())
    ) {
      return;
    }
    onUpdateCategories(categories.map((item) => item === category ? value : item));
    setEditingCategory(null);
  };

  const sections: {
    key: SectionKey;
    title: string;
    description: string;
    status: string;
    icon: LucideIcon;
  }[] = [
    {
      key: "campaign",
      title: "Campaign Goal and Tone",
      description: "Manage the options used to shape your campaign and writing style.",
      status: `${settings.campaignGoalOptions.length} goals / ${settings.writingToneOptions.length} tones`,
      icon: Target,
    },
    {
      key: "preferences",
      title: "AI & Sending Preferences",
      description: "Set how new drafts are written and sent.",
      status: "Configured",
      icon: SlidersHorizontal,
    },
    {
      key: "categories",
      title: "Saved Draft Categories",
      description: "Organize reusable drafts in your Saved Library.",
      status: `${categories.length} Categories`,
      icon: Mail,
    },
    {
      key: "signoff",
      title: "Default Email Sign-Off & Footer",
      description: "Keep every company email consistent.",
      status: "Configured",
      icon: Send,
    },
    {
      key: "alerts",
      title: "Alerts & Batch Reminders",
      description: "Choose which workspace reminders you receive.",
      status: "Active",
      icon: Bell,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative">
          <h2 className="text-xl font-bold">Settings</h2>
          <p className="mt-1 text-sm text-purple-200/80">
            Manage your AI writing, email categories, sign-off, and reminders.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {sections.map((section) => {
          const isOpen = openSection === section.key;
          const Icon = section.icon;

          return (
            <section
              key={section.key}
              className="overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`settings-section-${section.key}`}
                onClick={() => toggleSection(section.key)}
                className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-[#FAF8FF] sm:p-5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[#14092A]">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-[#64748B]">
                    {section.description}
                  </span>
                </span>
                <span className="hidden shrink-0 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">
                  {section.status}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div
                  id={`settings-section-${section.key}`}
                  className="border-t border-purple-100 p-4 sm:p-6"
                >
                  {section.key === "campaign" && (
                    <div className="space-y-4">
                      <p className="max-w-3xl text-sm leading-relaxed text-[#64748B]">
                        Keep goals and writing tones separate. Select an option to use it in
                        Campaign &amp; AI Setup, or add, rename, and remove options here.
                      </p>
                      <div className="grid gap-4 xl:grid-cols-2">
                        <CampaignOptionManager
                          title="Campaign Goals"
                          description="Choose the purpose of your outreach."
                          singularLabel="Goal"
                          options={settings.campaignGoalOptions}
                          selectedOption={settings.goal}
                          onSelect={(goal) => onUpdate({ ...settings, goal })}
                          onChangeOptions={(campaignGoalOptions, goal) =>
                            onUpdate({ ...settings, campaignGoalOptions, goal })
                          }
                        />
                        <CampaignOptionManager
                          title="Writing Tones"
                          description="Choose how your outreach should sound."
                          singularLabel="Tone"
                          options={settings.writingToneOptions}
                          selectedOption={settings.tone}
                          onSelect={(tone) => onUpdate({ ...settings, tone })}
                          onChangeOptions={(writingToneOptions, tone) =>
                            onUpdate({ ...settings, writingToneOptions, tone })
                          }
                        />
                      </div>
                    </div>
                  )}

                  {section.key === "preferences" && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="text-sm font-semibold text-[#14092A]">
                        Drafts per contact
                        <input
                          type="number"
                          min={1}
                          value={settings.draftCount}
                          onChange={(event) =>
                            onUpdate({ ...settings, draftCount: Number(event.target.value) })
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm font-semibold text-[#14092A]">
                        Contacts per batch
                        <input
                          type="number"
                          min={1}
                          value={settings.contactsPerBatch}
                          onChange={(event) =>
                            onUpdate({ ...settings, contactsPerBatch: Number(event.target.value) })
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm font-semibold text-[#14092A] md:col-span-2">
                        Daily sending times
                        <input
                          value={settings.sendingTimes}
                          onChange={(event) =>
                            onUpdate({ ...settings, sendingTimes: event.target.value })
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm font-semibold text-[#14092A] md:col-span-2">
                        Additional instructions
                        <textarea
                          rows={3}
                          value={settings.instructions}
                          onChange={(event) =>
                            onUpdate({ ...settings, instructions: event.target.value })
                          }
                          className={inputClass}
                        />
                      </label>
                    </div>
                  )}

                  {section.key === "categories" && (
                    <div>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          value={newCategory}
                          onChange={(event) => setNewCategory(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              addCategory();
                            }
                          }}
                          placeholder="e.g., Clinics & Services"
                          className="flex-1 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm outline-none focus:border-[#6D28D9]"
                        />
                        <button
                          type="button"
                          onClick={addCategory}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-3 text-sm font-semibold text-white"
                        >
                          <Plus className="h-4 w-4" />
                          Add Category
                        </button>
                      </div>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {categories.map((category) => (
                          <div
                            key={category}
                            className="flex items-center gap-2 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5"
                          >
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#14092A]">
                              {editingCategory === category ? (
                                <input
                                  autoFocus
                                  value={editingValue}
                                  onChange={(event) => setEditingValue(event.target.value)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") renameCategory(category);
                                  }}
                                  className="w-full rounded-lg border border-purple-200 bg-white px-2 py-1 text-sm outline-none"
                                />
                              ) : (
                                category
                              )}
                            </span>
                            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                              {categoryCount(category)} used
                            </span>
                            {editingCategory === category ? (
                              <button
                                type="button"
                                onClick={() => renameCategory(category)}
                                className="text-xs font-semibold text-[#6D28D9]"
                              >
                                Save
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategory(category);
                                  setEditingValue(category);
                                }}
                                aria-label={`Rename ${category}`}
                                className="text-[#64748B] hover:text-[#6D28D9]"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCategories(categories.filter((item) => item !== category))
                              }
                              aria-label={`Delete ${category}`}
                              className="text-[#94A3B8] hover:text-red-500"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-[#64748B]">
                        New categories appear in Saved Library when you create or filter templates.
                      </p>
                    </div>
                  )}

                  {section.key === "signoff" && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="text-sm font-semibold text-[#14092A]">
                        Sign-Off Name
                        <input
                          value={signOffName}
                          onChange={(event) => setSignOffName(event.target.value)}
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm font-semibold text-[#14092A]">
                        Title
                        <input
                          value={signOffTitle}
                          onChange={(event) => setSignOffTitle(event.target.value)}
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm font-semibold text-[#14092A] md:col-span-2">
                        Company Contact Line
                        <input
                          value={contactLine}
                          onChange={(event) => setContactLine(event.target.value)}
                          className={inputClass}
                        />
                      </label>
                      <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm text-[#475569] md:col-span-2">
                        <p>{signOffName},</p>
                        <p className="mt-1">{signOffTitle}</p>
                        <p>{contactLine}</p>
                        {includeUnsubscribe && (
                          <p className="mt-3 border-t border-purple-100 pt-3 text-xs text-[#64748B]">
                            If you no longer want these emails, reply and let us know.
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-purple-100 p-3 md:col-span-2">
                        <div>
                          <p className="text-sm font-semibold text-[#14092A]">
                            Include unsubscribe line
                          </p>
                          <p className="text-xs text-[#64748B]">
                            Show a simple opt-out line in new drafts.
                          </p>
                        </div>
                        <Toggle checked={includeUnsubscribe} onChange={setIncludeUnsubscribe} />
                      </div>
                    </div>
                  )}

                  {section.key === "alerts" && (
                    <div className="space-y-3">
                      {(
                        [
                          {
                            key: "drafts",
                            title: "New AI Drafts Ready",
                            text: "Notify me when AI finishes writing drafts for Pending Check.",
                          },
                          {
                            key: "batches",
                            title: "Batch Sending Reminder",
                            text: "Remind me 15 minutes before each scheduled batch (9:00 AM, 1:00 PM, 4:00 PM) goes out.",
                          },
                          {
                            key: "bounces",
                            title: "Bounce & Unsubscribe Alert",
                            text: "Notify me right away if a company email bounces or a contact unsubscribes.",
                          },
                        ] as const
                      ).map((alert) => (
                        <div
                          key={alert.key}
                          className="flex items-center justify-between gap-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#14092A]">{alert.title}</p>
                            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                              {alert.text}
                            </p>
                          </div>
                          <Toggle
                            checked={alerts[alert.key]}
                            onChange={(value) =>
                              setAlerts((current) => ({ ...current, [alert.key]: value }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
        >
          <Save className="h-4 w-4" />
          Save Settings
        </button>
      </div>
    </div>
  );
}
