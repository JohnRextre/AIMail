"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { AdminSendingRules } from "../types";

interface AdminSendingRulesTabProps {
  rules: AdminSendingRules;
  onSaveRules: (updated: AdminSendingRules) => void;
}

export function AdminSendingRulesTab({
  rules,
  onSaveRules,
}: AdminSendingRulesTabProps) {
  const [draft, setDraft] = useState<AdminSendingRules>(rules);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleToggleWindow = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, active: !w.active } : w
      ),
    }));
  };

  const handleUpdateWindow = (
    id: string,
    field: "time" | "label",
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, [field]: value } : w
      ),
    }));
  };

  const handleAddWindow = () => {
    const nextNum = draft.windows.length + 1;
    setDraft((prev) => ({
      ...prev,
      windows: [
        ...prev.windows,
        {
          id: `w-${Date.now()}`,
          time: "6:00 PM",
          label: `Batch Window ${nextNum}`,
          active: true,
        },
      ],
    }));
  };

  const handleRemoveWindow = (id: string) => {
    if (draft.windows.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      windows: prev.windows.filter((w) => w.id !== id),
    }));
  };

  const handleSave = () => {
    onSaveRules(draft);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Dark Midnight Purple Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-purple-500/15 blur-2xl"
        />
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
            <SlidersHorizontal className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-white">
              Company-Wide Sending &amp; Batch Rules
            </h2>
            <p className="mt-1 text-sm text-purple-200">
              Set the default daily sending limits, batch times, and natural
              delay between emails for FSudoLab.
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation Banner */}
      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-xs"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Default sending rules saved!</span>
        </div>
      )}

      {/* Two Clean Configuration Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Card — Default Batch & Delay Limits */}
        <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-purple-100 bg-purple-50/70 px-5 py-4 text-sm font-semibold text-[#14092A]">
            <ShieldCheck className="h-4 w-4 text-[#6D28D9]" />
            Default Batch &amp; Delay Limits
          </div>

          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Default Contacts per Batch
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.contactsPerBatch}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contactsPerBatch: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Daily Sending Limit (Max Emails/Day)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={draft.dailyLimit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      dailyLimit: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Minimum Delay Between Emails (Seconds)
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={draft.minDelaySeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minDelaySeconds: Math.max(5, Number(e.target.value) || 5),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Maximum Delay Between Emails (Seconds)
                </label>
                <input
                  type="number"
                  min={10}
                  max={600}
                  value={draft.maxDelaySeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      maxDelaySeconds: Math.max(
                        prev.minDelaySeconds,
                        Number(e.target.value) || 10
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
            </div>

            <p className="rounded-xl border border-purple-100 bg-purple-50/50 px-3.5 py-2.5 text-xs text-[#475569]">
              A {draft.minDelaySeconds}–{draft.maxDelaySeconds} second delay
              between each email makes sending look natural and helps avoid spam
              filters.
            </p>

            {/* Locked Safety Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-purple-200 bg-[#FAF8FF] p-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold text-[#14092A]">
                    Require Employee Check Before Sending
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                    <Lock className="h-3 w-3" />
                    Required by Company Policy
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#475569]">
                  Locked ON so no unchecked email can ever be sent automatically.
                </p>
              </div>

              <button
                type="button"
                disabled
                aria-label="Require Employee Check Before Sending (Locked ON)"
                className="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed items-center rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] p-0.5 opacity-90"
              >
                <span className="inline-block h-5 w-5 translate-x-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Card — Default Daily Sending Times */}
        <div className="flex flex-col rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
              <Clock className="h-4 w-4 text-[#6D28D9]" />
              Default Daily Sending Times
            </div>
            <button
              type="button"
              onClick={handleAddWindow}
              className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Sending Time
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
            <div className="space-y-3">
              {draft.windows.map((win) => (
                <div
                  key={win.id}
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3 sm:flex-nowrap"
                >
                  {/* Active Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleWindow(win.id)}
                    aria-label={`Toggle ${win.label}`}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      win.active
                        ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
                        : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        win.active ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>

                  {/* Time Input */}
                  <input
                    type="text"
                    value={win.time}
                    onChange={(e) =>
                      handleUpdateWindow(win.id, "time", e.target.value)
                    }
                    aria-label="Sending time"
                    className="w-24 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />

                  {/* Label Input */}
                  <input
                    type="text"
                    value={win.label}
                    onChange={(e) =>
                      handleUpdateWindow(win.id, "label", e.target.value)
                    }
                    aria-label="Batch label"
                    className="min-w-0 flex-1 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-xs text-[#475569] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />

                  {draft.windows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveWindow(win.id)}
                      aria-label={`Remove ${win.label}`}
                      className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
            >
              Save Default Rules
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
