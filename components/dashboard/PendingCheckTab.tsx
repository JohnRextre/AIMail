"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Edit3, Search, Trash2 } from "lucide-react";
import { EditDraftModal } from "./EditDraftModal";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import { PaginationFooter } from "./PaginationFooter";
import type { DraftCategory, DraftItem, SavedEmailItem } from "./types";

interface PendingCheckTabProps {
  drafts: DraftItem[];
  attachmentsAvailable: boolean;
  richTextAvailable: boolean;
  savedEmails: SavedEmailItem[];
  onUpdateDraft: (id: string, updates: Partial<DraftItem>) => void;
  onAutosaveDraft: (
    id: string,
    updates: Pick<DraftItem, "subject" | "body" | "bodyHtml">,
  ) => Promise<void>;
  onApproveDraft: (id: string, updates?: Partial<DraftItem>) => void;
  onRejectDraft: (id: string) => void;
  onApproveDrafts: (ids: string[]) => void;
  onRejectDrafts: (ids: string[]) => void;
  onSaveToLibrary: (draft: DraftItem) => void;
}

type CategoryFilter = "All" | DraftCategory;

const CATEGORY_FILTERS: CategoryFilter[] = [
  "All",
  "Retail & Stores",
  "Clinics & Services",
  "Logistics & Operations",
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

export function PendingCheckTab({
  drafts,
  attachmentsAvailable,
  richTextAvailable,
  savedEmails,
  onUpdateDraft,
  onAutosaveDraft,
  onApproveDraft,
  onRejectDraft,
  onApproveDrafts,
  onRejectDrafts,
  onSaveToLibrary,
}: PendingCheckTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");
  const [showLimit, setShowLimit] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredDrafts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return drafts.filter((draft) => {
      const matchesCategory =
        categoryFilter === "All" || draft.category === categoryFilter;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        draft.name.toLowerCase().includes(query) ||
        draft.company.toLowerCase().includes(query) ||
        draft.email.toLowerCase().includes(query) ||
        draft.subject.toLowerCase().includes(query)
      );
    });
  }, [drafts, searchQuery, categoryFilter]);

  const totalItems = filteredDrafts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / showLimit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * showLimit;
  const visibleDrafts = filteredDrafts.slice(startIndex, startIndex + showLimit);
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(startIndex + visibleDrafts.length, totalItems);

  const activeDraft = drafts.find((d) => d.id === activeDraftId) ?? null;

  // Keep selectedIds synced with existing drafts
  const validSelectedIds = useMemo(() => {
    const draftIdSet = new Set(drafts.map((d) => d.id));
    return selectedIds.filter((id) => draftIdSet.has(id));
  }, [drafts, selectedIds]);

  const selectedSet = useMemo(
    () => new Set(validSelectedIds),
    [validSelectedIds]
  );

  const allOnPageSelected =
    visibleDrafts.length > 0 &&
    visibleDrafts.every((d) => selectedSet.has(d.id));

  const toggleSelectAllOnPage = () => {
    if (allOnPageSelected) {
      const pageIds = new Set(visibleDrafts.map((d) => d.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set(validSelectedIds);
      visibleDrafts.forEach((d) => merged.add(d.id));
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      {/* Dark Midnight Purple Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Pending Check</h2>
            <p className="mt-1 text-sm text-purple-200/80">
              Review AI-written drafts in a compact list. Click{" "}
              <span className="font-semibold text-white">Check</span> to edit
              full details or{" "}
              <span className="font-semibold text-white">Approve</span> to queue
              right away.
            </p>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">
            {drafts.length} Waiting for Check
          </span>
        </div>
      </div>

      {!attachmentsAvailable && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          Drafts still work, but attachment storage is not set up or currently reachable. Run <code>supabase/draft-attachments.sql</code> in Supabase, then reload to use attachments.
        </div>
      )}

      {/* Top Toolbar: Search, Category Filter, Select All & Show Selector */}
      <div className="space-y-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, company, email, or subject..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-2 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          {/* Select All on Page + Show Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
            {visibleDrafts.length > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-purple-200 bg-[#FAF8FF] px-3 py-1.5 text-xs font-semibold text-[#14092A] transition-colors hover:bg-purple-50">
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={toggleSelectAllOnPage}
                  className="h-3.5 w-3.5 rounded border-purple-300 text-[#6D28D9] accent-[#6D28D9]"
                />
                <span>Select All on Page</span>
              </label>
            )}

            <OwnerSelect
                value={showLimit}
                options={SHOW_OPTIONS}
                onChange={(value) => {
                  setShowLimit(value);
                  setCurrentPage(1);
                }}
                ariaLabel={`Show ${showLimit} pending drafts`}
                containerClassName="w-[132px]"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {CATEGORY_FILTERS.map((cat) => {
            const isActive = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setCategoryFilter(cat);
                  setCurrentPage(1);
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {validSelectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-200 bg-purple-50/90 px-4 py-3 shadow-xs">
          <span className="text-xs font-bold text-[#14092A]">
            {validSelectedIds.length} draft
            {validSelectedIds.length === 1 ? "" : "s"} selected
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onApproveDrafts(validSelectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-opacity hover:opacity-95"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Approve Selected</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onRejectDrafts(validSelectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reject Selected</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Compact Draft Rows */}
      {visibleDrafts.length === 0 ? (
        <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 text-base font-semibold text-[#14092A]">
            {drafts.length === 0 ? "All caught up!" : "No matching drafts"}
          </h3>
          <p className="mt-1 text-sm text-[#475569]">
            {drafts.length === 0
              ? "No drafts are waiting to be checked. Generate new drafts in Campaign & AI Setup."
              : "Try clearing your search or choosing another category filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleDrafts.map((draft) => {
            const isChecked = selectedSet.has(draft.id);
            return (
              <div
                key={draft.id}
                className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm transition-all sm:flex-row sm:items-center sm:justify-between ${
                  isChecked
                    ? "border-[#6D28D9] bg-purple-50/30"
                    : "border-purple-100/80 hover:border-purple-300"
                }`}
              >
                {/* Left: Checkbox + Recipient, Company, Context Pill & Truncated Subject */}
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelectOne(draft.id)}
                    aria-label={`Select draft for ${draft.name}`}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-purple-300 text-[#6D28D9] accent-[#6D28D9]"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#14092A]">
                        {draft.name}
                      </span>
                      <span className="text-xs text-[#475569]">
                        ({draft.email})
                      </span>
                      <span className="text-xs font-medium text-[#14092A]">
                        &bull; {draft.company}
                      </span>
                      <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-[#6D28D9]">
                        {draft.context}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#475569]">
                      <span className="font-semibold text-[#14092A]">
                        Subject:
                      </span>{" "}
                      {draft.subject}
                    </p>
                  </div>
                </div>

                {/* Right: Check & Approve Action Buttons */}
                <div className="flex shrink-0 items-center gap-2 pl-7 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => setActiveDraftId(draft.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Check</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onApproveDraft(draft.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Numbered Pagination Footer */}
      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        totalItems={totalItems}
        itemLabel="drafts"
        onPageChange={(page) => setCurrentPage(page)}
      />

      {/* Full-View Gmail-Style Edit Draft Modal */}
      {activeDraft && (
        <EditDraftModal
          draft={activeDraft}
          attachmentsAvailable={attachmentsAvailable}
          richTextAvailable={richTextAvailable}
          savedEmails={savedEmails}
          onAutosave={(updates) => onAutosaveDraft(activeDraft.id, {
            ...updates,
            bodyHtml: richTextAvailable ? updates.bodyHtml : undefined,
          })}
          onSaveAndClose={(updates) => {
            onUpdateDraft(activeDraft.id, updates);
            setActiveDraftId(null);
          }}
          onSaveToLibrary={(updates) => {
            onUpdateDraft(activeDraft.id, updates);
            onSaveToLibrary({ ...activeDraft, ...updates });
          }}
          onSaveAndApprove={(updates) => {
            onUpdateDraft(activeDraft.id, updates);
            onApproveDraft(activeDraft.id, updates);
            setActiveDraftId(null);
          }}
          onReject={() => {
            onRejectDraft(activeDraft.id);
            setActiveDraftId(null);
          }}
        />
      )}
    </div>
  );
}
