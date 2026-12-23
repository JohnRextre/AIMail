"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Filter,
  History,
  MailCheck,
  Pencil,
  Sparkles,
  Upload,
} from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { EditDraftModal } from "./EditDraftModal";
import type { AccountActivity, DashboardTab, DraftItem, SavedEmailItem } from "./types";

interface DashboardOverviewTabProps {
  pendingCount: number;
  queuedCount: number;
  sentTodayCount: number;
  drafts: DraftItem[];
  savedEmails: SavedEmailItem[];
  accountActivity: AccountActivity[];
  onTabChange: (tab: DashboardTab) => void;
  onApproveDraft: (id: string) => void;
  onUpdateDraft: (id: string, updates: Partial<DraftItem>) => void;
  onAutosaveDraft: (
    id: string,
    updates: Pick<DraftItem, "subject" | "body" | "bodyHtml">,
  ) => Promise<void>;
  onRejectDraft: (id: string) => void;
  onSaveToLibrary: (draft: DraftItem) => void | Promise<void>;
}

export function DashboardOverviewTab({
  pendingCount,
  queuedCount,
  sentTodayCount,
  drafts,
  savedEmails,
  accountActivity,
  onTabChange,
  onApproveDraft,
  onUpdateDraft,
  onAutosaveDraft,
  onRejectDraft,
  onSaveToLibrary,
}: DashboardOverviewTabProps) {
  const quickDrafts = drafts.slice(0, 4);
  const [selectedId, setSelectedId] = useState<string>(
    quickDrafts[0]?.id ?? ""
  );
  const [editingDraft, setEditingDraft] = useState<DraftItem | null>(null);

  const selectedDraft =
    quickDrafts.find((d) => d.id === selectedId) ?? quickDrafts[0] ?? null;

  const progressPct = Math.min(100, Math.round((sentTodayCount / 30) * 100));

  const selectNextCandidate = (id: string) => {
    const idx = quickDrafts.findIndex((d) => d.id === id);
    const remaining = drafts.filter((d) => d.id !== id);
    const nextCandidate = remaining[idx] ?? remaining[0] ?? null;
    setSelectedId(nextCandidate?.id ?? "");
  };

  const handleApproveSelected = (id: string) => {
    onApproveDraft(id);
    selectNextCandidate(id);
  };

  const handleRejectSelected = (id: string) => {
    onRejectDraft(id);
    selectNextCandidate(id);
  };

  return (
    <div className="space-y-5">
      {/* 1. Top Bento Hero Row */}
      <FadeIn delay={0}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Bento Card (7 cols): Dark Midnight Purple Sending & Batch Timeline */}
          <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#14092A] via-[#1E0E3F] to-[#291254] p-6 text-white shadow-xl shadow-purple-950/15 lg:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-purple-500/20 blur-3xl"
            />

            {/* Top Row */}
            <div className="relative flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-purple-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                NEXT BATCH AT 1:00 PM
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-purple-200/90">
                <Clock className="h-3 w-3 text-purple-300" />
                30–90s natural delay
              </span>
            </div>

            {/* Middle Metric & Progress Bar */}
            <div className="relative mt-5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {sentTodayCount} / 30
                </span>
                <span className="text-sm font-medium text-purple-200/80">
                  emails sent today
                </span>
              </div>
              <p className="mt-1 text-xs text-purple-200/75">
                {queuedCount} approved email{queuedCount !== 1 ? "s" : ""} queued
                for 1:00 PM
              </p>

              <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#C084FC] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Interactive 3-Batch Visual Stepper */}
            <div className="relative mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {/* 9:00 AM */}
              <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">9:00 AM</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                </div>
                <p className="mt-1 text-[11px] font-medium text-emerald-300">
                  10 Sent &bull; Done
                </p>
              </div>

              {/* 1:00 PM */}
              <div className="rounded-2xl border border-purple-400 bg-purple-500/20 px-3.5 py-3 shadow-sm shadow-purple-500/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">1:00 PM</span>
                  <span className="h-2 w-2 rounded-full bg-purple-300" />
                </div>
                <p className="mt-1 text-[11px] font-semibold text-purple-100">
                  {queuedCount} Queued &bull; Up Next
                </p>
              </div>

              {/* 4:00 PM */}
              <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-100">
                    4:00 PM
                  </span>
                  <Clock className="h-3.5 w-3.5 text-purple-300/70" />
                </div>
                <p className="mt-1 text-[11px] text-purple-200/70">
                  10 Slots Open
                </p>
              </div>
            </div>
          </div>

          {/* Right Bento Grid (5 cols): 2x2 Matching Compact Stat Tiles */}
          <div className="grid grid-cols-2 gap-3.5 lg:col-span-5">
            {/* Tile 1 — Pending Check */}
            <button
              type="button"
              onClick={() => onTabChange("pending")}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-purple-100 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="mt-3">
                <p className="text-2xl font-bold text-[#14092A]">
                  {pendingCount}
                </p>
                <p className="text-xs font-semibold text-[#14092A]">
                  Pending Check
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  Needs review
                </p>
              </div>
            </button>

            {/* Tile 2 — Approved & Queued */}
            <button
              type="button"
              onClick={() => onTabChange("queue")}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-purple-100 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-[#6D28D9] transition-transform duration-200 group-hover:scale-105">
                <MailCheck className="h-4 w-4" />
              </span>
              <div className="mt-3">
                <p className="text-2xl font-bold text-[#14092A]">
                  {queuedCount}
                </p>
                <p className="text-xs font-semibold text-[#14092A]">
                  Approved &amp; Queued
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  Ready to send
                </p>
              </div>
            </button>

            {/* Tile 3 — Cleaned Contacts */}
            <div className="group flex flex-col justify-between rounded-2xl border border-purple-100 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 transition-transform duration-200 group-hover:scale-105">
                <Filter className="h-4 w-4" />
              </span>
              <div className="mt-3">
                <p className="text-xl font-bold text-[#14092A]">5 filtered</p>
                <p className="text-xs font-semibold text-[#14092A]">
                  Cleaned Contacts
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  Duplicates &amp; opt-outs
                </p>
              </div>
            </div>

            {/* Tile 4 — Upload Contact List */}
            <button
              type="button"
              onClick={() => onTabChange("library")}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-purple-100 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9] transition-transform duration-200 group-hover:scale-105">
                <Upload className="h-4 w-4" />
              </span>
              <div className="mt-3">
                <p className="text-sm font-bold text-[#14092A]">Saved Library</p>
                <p className="text-xs font-semibold text-[#14092A]">
                  Upload Contact List
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  Manage drafts and contact lists
                </p>
              </div>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* 2. Bottom Interactive Split Workspace */}
      <FadeIn delay={100}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Panel (7 cols): Quick Check & Approve Split Card */}
          <div className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
              <h3 className="text-sm font-bold text-[#14092A]">
                Quick Check &amp; Approve
              </h3>
              <button
                type="button"
                onClick={() => onTabChange("pending")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B18E6]"
              >
                <span>View All Pending ({pendingCount})</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {quickDrafts.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-[#14092A]">
                  All drafts have been checked!
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Upload a contact list in Saved Library or generate more drafts in Campaign &amp; AI Setup.
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange("library")}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2.5 text-xs font-semibold !text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-95"
                >
                  <Upload className="h-3.5 w-3.5 text-white" />
                  <span>Open Saved Library</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Draft Selector List (5 cols) */}
                <div className="divide-y divide-purple-100/70 border-b border-purple-100 md:col-span-5 md:border-r md:border-b-0">
                  {quickDrafts.map((draft) => {
                    const isSelected = selectedDraft?.id === draft.id;
                    return (
                      <button
                        key={draft.id}
                        type="button"
                        onClick={() => setSelectedId(draft.id)}
                        className={`w-full px-4 py-3.5 text-left transition-colors ${
                          isSelected
                            ? "border-l-4 border-l-[#6D28D9] bg-purple-50/70"
                            : "border-l-4 border-l-transparent hover:bg-purple-50/40"
                        }`}
                      >
                        <p className="truncate text-xs font-bold text-[#14092A]">
                          {draft.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-[#475569]">
                          {draft.company}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-[#6D28D9]">
                          {draft.subject}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Live Draft Instant Preview (7 cols) */}
                {selectedDraft && (
                  <div className="flex flex-col justify-between bg-[#FAF8FF]/60 p-4 sm:p-5 md:col-span-7">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#14092A]">
                            To: {selectedDraft.name}
                          </p>
                          <p className="truncate text-[11px] text-[#475569]">
                            {selectedDraft.email}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                          {selectedDraft.company} &bull; {selectedDraft.context}
                        </span>
                      </div>

                      <div className="rounded-xl border border-purple-100 bg-white p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                          Subject Line
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#14092A]">
                          {selectedDraft.subject}
                        </p>
                      </div>

                      <div className="rounded-xl border border-purple-100 bg-white p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                          Email Message
                        </p>
                        <p className="mt-1.5 max-h-44 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[#475569]">
                          {selectedDraft.body}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-purple-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => setEditingDraft(selectedDraft)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#14092A] transition-colors hover:bg-purple-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#6D28D9]" />
                        Edit in Full
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveSelected(selectedDraft.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold !text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-95"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                        Approve Now
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Panel (5 cols): Recent Workspace Activity */}
          <div className="flex flex-col justify-between rounded-3xl border border-purple-100 bg-white p-5 shadow-sm lg:col-span-5">
            <div>
              <h3 className="text-sm font-bold text-[#14092A]">
                Recent Workspace Activity
              </h3>

              {accountActivity.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-purple-200 bg-[#FAF8FF] px-4 py-8 text-center text-xs text-[#64748B]">
                  No recent workspace activity.
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {accountActivity.slice(0, 3).map((event) => (
                    <div
                      key={event.id}
                      className="flex items-start gap-3 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#6D28D9]">
                        <History className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#14092A]">{event.action}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#64748B]">
                          {event.detail}
                        </p>
                        <p className="mt-1 text-[10px] text-[#94A3B8]">{event.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-purple-100 pt-3.5">
              <button
                type="button"
                onClick={() => onTabChange("queue")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B18E6]"
              >
                <span>View Sending Logs</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* Gmail-Style Floating Edit in Full Modal */}
      {editingDraft && (
        <EditDraftModal
          draft={editingDraft}
          savedEmails={savedEmails}
          onAutosave={(updates) => onAutosaveDraft(editingDraft.id, updates)}
          onSaveAndClose={(updates) => {
            onUpdateDraft(editingDraft.id, updates);
            setEditingDraft(null);
          }}
          onSaveToLibrary={async (updates) => {
            onUpdateDraft(editingDraft.id, updates);
            await onSaveToLibrary({ ...editingDraft, ...updates });
          }}
          onSaveAndApprove={(updates) => {
            onUpdateDraft(editingDraft.id, updates);
            handleApproveSelected(editingDraft.id);
            setEditingDraft(null);
          }}
          onReject={() => {
            handleRejectSelected(editingDraft.id);
            setEditingDraft(null);
          }}
        />
      )}
    </div>
  );
}
