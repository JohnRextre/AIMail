"use client";

import { useState } from "react";
import { Bell, ChevronDown, Edit3, Mail, Plus, Save, Send, SlidersHorizontal, Trash2 } from "lucide-react";
import type { AISettings, SavedEmailItem } from "./types";

interface SettingsTabProps {
  settings: AISettings;
  onUpdate: (settings: AISettings) => void;
  onSave: () => void;
  categories: string[];
  savedEmails: SavedEmailItem[];
  onUpdateCategories: (categories: string[]) => void;
}

export interface AccountActivity {
  id: string;
  action: string;
  detail: string;
  time: string;
}

type SectionKey = "preferences" | "categories" | "signoff" | "alerts";

const inputClass = "mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15";

function Toggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500/30 ${checked ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" : "bg-slate-300"}`}><span className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} /></button>;
}

export function SettingsTab({ settings, onUpdate, onSave, categories, savedEmails, onUpdateCategories }: SettingsTabProps) {
  const [openSection, setOpenSection] = useState<SectionKey | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [signOffName, setSignOffName] = useState("FSudoLab Team");
  const [signOffTitle, setSignOffTitle] = useState("Email Outreach Team");
  const [contactLine, setContactLine] = useState("hello@fsudolab.com • Bulacan, Philippines");
  const [includeUnsubscribe, setIncludeUnsubscribe] = useState(true);
  const [alerts, setAlerts] = useState({ drafts: true, batches: true, bounces: true });

  const toggleSection = (section: SectionKey) => setOpenSection((current) => current === section ? null : section);
  const categoryCount = (category: string) => savedEmails.filter((email) => email.tag === category).length;
  const addCategory = () => {
    const value = newCategory.trim();
    if (!value || categories.some((category) => category.toLowerCase() === value.toLowerCase())) return;
    onUpdateCategories([...categories, value]);
    setNewCategory("");
  };
  const renameCategory = (category: string) => {
    const value = editingValue.trim();
    if (!value || categories.some((item) => item !== category && item.toLowerCase() === value.toLowerCase())) return;
    onUpdateCategories(categories.map((item) => item === category ? value : item));
    setEditingCategory(null);
  };

  const sections: { key: SectionKey; title: string; description: string; status: string; icon: typeof SlidersHorizontal }[] = [
    { key: "preferences", title: "AI & Sending Preferences", description: "Set how new drafts are written and sent.", status: "Configured", icon: SlidersHorizontal },
    { key: "categories", title: "Saved Email Categories", description: "Organize templates in your Saved Email Library.", status: `${categories.length} Categories`, icon: Mail },
    { key: "signoff", title: "Default Email Sign-Off & Footer", description: "Keep every company email consistent.", status: "Configured", icon: Send },
    { key: "alerts", title: "Alerts & Batch Reminders", description: "Choose which workspace reminders you receive.", status: "Active", icon: Bell },
  ];

  return <div className="space-y-5">
    <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6"><div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl" /><div className="relative"><h2 className="text-xl font-bold">Settings</h2><p className="mt-1 text-sm text-purple-200/80">Manage your AI writing, email categories, sign-off, and reminders.</p></div></div>
    <div className="space-y-3">
      {sections.map((section) => { const isOpen = openSection === section.key; const Icon = section.icon; return <div key={section.key} className="overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm"><button type="button" onClick={() => toggleSection(section.key)} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-[#FAF8FF] sm:p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-[#14092A]">{section.title}</span><span className="mt-0.5 block truncate text-xs text-[#64748B]">{section.description}</span></span><span className="hidden rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] sm:inline-flex">{section.status}</span><ChevronDown className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} /></button>{isOpen && <div className="border-t border-purple-100 p-4 sm:p-6">{section.key === "preferences" && <div className="grid gap-4 md:grid-cols-2"><label className="text-sm font-semibold text-[#14092A]">Campaign goal<input value={settings.goal} onChange={(e) => onUpdate({ ...settings, goal: e.target.value })} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Writing tone<input value={settings.tone} onChange={(e) => onUpdate({ ...settings, tone: e.target.value })} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Drafts per contact<input type="number" min={1} value={settings.draftCount} onChange={(e) => onUpdate({ ...settings, draftCount: Number(e.target.value) })} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Contacts per batch<input type="number" min={1} value={settings.contactsPerBatch} onChange={(e) => onUpdate({ ...settings, contactsPerBatch: Number(e.target.value) })} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A] md:col-span-2">Daily sending times<input value={settings.sendingTimes} onChange={(e) => onUpdate({ ...settings, sendingTimes: e.target.value })} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A] md:col-span-2">Additional instructions<textarea rows={3} value={settings.instructions} onChange={(e) => onUpdate({ ...settings, instructions: e.target.value })} className={inputClass} /></label><button type="button" onClick={onSave} className="inline-flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white"><Save className="h-4 w-4" /> Save Preferences</button></div>}
      {section.key === "categories" && <div><div className="flex flex-col gap-2 sm:flex-row"><input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory(); } }} placeholder="e.g., Clinics & Services" className="flex-1 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm outline-none focus:border-[#6D28D9]" /><button type="button" onClick={addCategory} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-3 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Add Category</button></div><div className="mt-4 grid gap-2 sm:grid-cols-2">{categories.map((category) => <div key={category} className="flex items-center gap-2 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5"><span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#14092A]">{editingCategory === category ? <input autoFocus value={editingValue} onChange={(e) => setEditingValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") renameCategory(category); }} className="w-full rounded-lg border border-purple-200 bg-white px-2 py-1 text-sm outline-none" /> : category}</span><span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">{categoryCount(category)} used</span>{editingCategory === category ? <button type="button" onClick={() => renameCategory(category)} className="text-xs font-semibold text-[#6D28D9]">Save</button> : <button type="button" onClick={() => { setEditingCategory(category); setEditingValue(category); }} aria-label={`Rename ${category}`} className="text-[#64748B] hover:text-[#6D28D9]"><Edit3 className="h-4 w-4" /></button>}<button type="button" onClick={() => onUpdateCategories(categories.filter((item) => item !== category))} aria-label={`Delete ${category}`} className="text-[#94A3B8] hover:text-red-500"><Trash2 className="h-4 w-4" /></button></div>)}</div><p className="mt-3 text-xs text-[#64748B]">New categories appear in Saved Email Library when you create or filter templates.</p></div>}
      {section.key === "signoff" && <div className="grid gap-4 md:grid-cols-2"><label className="text-sm font-semibold text-[#14092A]">Sign-Off Name<input value={signOffName} onChange={(e) => setSignOffName(e.target.value)} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Title<input value={signOffTitle} onChange={(e) => setSignOffTitle(e.target.value)} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A] md:col-span-2">Company Contact Line<input value={contactLine} onChange={(e) => setContactLine(e.target.value)} className={inputClass} /></label><div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm text-[#475569] md:col-span-2"><p>{signOffName},</p><p className="mt-1">{signOffTitle}</p><p>{contactLine}</p>{includeUnsubscribe && <p className="mt-3 border-t border-purple-100 pt-3 text-xs text-[#64748B]">If you no longer want these emails, reply and let us know.</p>}</div><div className="flex items-center justify-between rounded-xl border border-purple-100 p-3 md:col-span-2"><div><p className="text-sm font-semibold text-[#14092A]">Include unsubscribe line</p><p className="text-xs text-[#64748B]">Show a simple opt-out line in new drafts.</p></div><Toggle checked={includeUnsubscribe} onChange={setIncludeUnsubscribe} /></div></div>}
      {section.key === "alerts" && <div className="space-y-3">{([{ key: "drafts", title: "New AI Drafts Ready", text: "Notify me when AI finishes writing drafts for Pending Check." }, { key: "batches", title: "Batch Sending Reminder", text: "Remind me 15 minutes before each scheduled batch (9:00 AM, 1:00 PM, 4:00 PM) goes out." }, { key: "bounces", title: "Bounce & Unsubscribe Alert", text: "Notify me right away if a company email bounces or a contact unsubscribes." }] as const).map((alert) => <div key={alert.key} className="flex items-center justify-between gap-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-4"><div><p className="text-sm font-semibold text-[#14092A]">{alert.title}</p><p className="mt-1 text-xs leading-relaxed text-[#64748B]">{alert.text}</p></div><Toggle checked={alerts[alert.key]} onChange={(value) => setAlerts((current) => ({ ...current, [alert.key]: value }))} /></div>)}</div>}
      </div>}</div>; })}
    </div>
  </div>;
}
