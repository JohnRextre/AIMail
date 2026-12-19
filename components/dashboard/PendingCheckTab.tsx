"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Globe2,
  Mail,
  MapPin,
  Phone,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { EditDraftModal } from "./EditDraftModal";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import { PaginationFooter } from "./PaginationFooter";
import {
  LEAD_DISCOVERY_RESULT_MARKER,
  type DraftCategory,
  type DraftItem,
  type LeadDiscoveryResultSnapshot,
  type SavedEmailItem,
} from "./types";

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
  onSaveToLibrary: (draft: DraftItem) => void | Promise<void>;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isSafeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isLeadDiscoverySnapshot(value: unknown): value is LeadDiscoveryResultSnapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value.company === "string" &&
    typeof value.title === "string" &&
    typeof value.sourceUrl === "string" &&
    isSafeHttpsUrl(value.sourceUrl) &&
    typeof value.officialWebsite === "boolean" &&
    isNullableString(value.businessSummary) &&
    Array.isArray(value.productsServices) &&
    value.productsServices.every((item) => typeof item === "string") &&
    typeof value.opportunity === "string" &&
    isNullableString(value.location) &&
    Array.isArray(value.contactMethods) &&
    value.contactMethods.every((item) => typeof item === "string") &&
    typeof value.businessEmail === "string" &&
    isNullableString(value.contactEmail) &&
    isNullableString(value.emailSource) &&
    Array.isArray(value.phoneNumbers) &&
    value.phoneNumbers.every((item) => typeof item === "string") &&
    Array.isArray(value.socialLinks) &&
    value.socialLinks.every((item) =>
      isRecord(item) &&
      typeof item.platform === "string" &&
      typeof item.url === "string" &&
      isSafeHttpsUrl(item.url)
    ) &&
    isNullableString(value.contactInfoSource) &&
    Array.isArray(value.observedCapabilities) &&
    value.observedCapabilities.every((item) =>
      isRecord(item) && typeof item.feature === "string" && typeof item.evidence === "string"
    ) &&
    (value.workflowEvidence === undefined || typeof value.workflowEvidence === "string") &&
    typeof value.sourceText === "string"
  );
}

function getLeadDiscoverySnapshot(context: string): LeadDiscoveryResultSnapshot | null {
  const markerIndex = context.indexOf(LEAD_DISCOVERY_RESULT_MARKER);
  if (markerIndex < 0) return null;

  try {
    const snapshot: unknown = JSON.parse(
      context.slice(markerIndex + LEAD_DISCOVERY_RESULT_MARKER.length).trim()
    );
    return isLeadDiscoverySnapshot(snapshot) ? snapshot : null;
  } catch {
    return null;
  }
}

function getLeadDiscoverySource(context: string) {
  const match = context.match(/(?:^|\n)Source:\s*(https?:\/\/\S+)/i);
  return match?.[1] ?? null;
}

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
  const [activeResultDraftId, setActiveResultDraftId] = useState<string | null>(null);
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
  const activeResultDraft = drafts.find((d) => d.id === activeResultDraftId) ?? null;
  const activeResult = activeResultDraft
    ? getLeadDiscoverySnapshot(activeResultDraft.context)
    : null;
  const activeResultSource = activeResult?.sourceUrl
    ?? (activeResultDraft ? getLeadDiscoverySource(activeResultDraft.context) : null);

  useEffect(() => {
    if (!activeResultDraft) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveResultDraftId(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeResultDraft]);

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
              <span className="font-semibold text-white">Result</span> to review Lead Discovery evidence,{" "}
              <span className="font-semibold text-white">Check</span> to edit
              the draft, or{" "}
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
            const isLeadDiscoveryDraft = draft.context.startsWith("Lead Discovery:");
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
                      {isLeadDiscoveryDraft ? (
                        <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-[#4C1D95]">
                          Lead Discovery
                        </span>
                      ) : draft.context.trim() ? (
                        <span className="max-w-full truncate rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-[#4C1D95]">
                          {draft.context}
                        </span>
                      ) : null}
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
                <div className="flex w-full flex-wrap items-center gap-1.5 pl-7 sm:w-auto sm:gap-2 sm:pl-0">
                  {isLeadDiscoveryDraft && (
                    <button
                      type="button"
                      onClick={() => setActiveResultDraftId(draft.id)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#4C1D95] transition-colors hover:border-[#6D28D9] hover:bg-purple-50 sm:px-3.5 sm:text-xs"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Result</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveDraftId(draft.id)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-50 sm:px-3.5 sm:text-xs"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Check</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onApproveDraft(draft.id)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-2.5 py-2 text-[11px] font-semibold text-white shadow-sm shadow-purple-600/20 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98] sm:px-3.5 sm:text-xs"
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
          onSaveToLibrary={async (updates) => {
            onUpdateDraft(activeDraft.id, updates);
            await onSaveToLibrary({ ...activeDraft, ...updates });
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
      {activeResultDraft && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[130] bg-slate-950/70 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-discovery-result-title"
            className={`owner-portal-dialog mx-auto flex h-dvh w-full ${
              activeResult ? "max-w-5xl" : "max-w-2xl"
            } flex-col overflow-hidden border border-purple-100 bg-white shadow-2xl sm:my-8 sm:h-[calc(100dvh-4rem)] sm:rounded-2xl`}
          >
            <header className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-4 py-4 text-white sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-purple-200">
                  Exa search result
                </p>
                <h2 id="lead-discovery-result-title" className="mt-1 truncate text-lg font-bold">
                  {activeResult?.company ?? activeResultDraft.company}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveResultDraftId(null)}
                aria-label="Close lead discovery result"
                className="shrink-0 rounded-xl p-2 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              {activeResult ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-4">
                    {activeResult.businessSummary && (
                      <section className="rounded-xl border border-purple-100 bg-white p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[#4C1D95]">
                          Business summary
                        </h3>
                        <p className="mt-1.5 break-words text-sm leading-relaxed text-[#14092A]">
                          {activeResult.businessSummary}
                        </p>
                      </section>
                    )}

                    <section className="rounded-xl border border-purple-100 bg-white p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#4C1D95]">
                        Potential service opportunity
                      </h3>
                      <p className="mt-1.5 break-words text-sm leading-relaxed text-[#14092A]">
                        {activeResult.opportunity}
                      </p>
                      {activeResult.workflowEvidence && (
                        <p className="mt-2 border-l-2 border-purple-300 pl-2 text-xs leading-relaxed text-[#475569]">
                          Source evidence: “{activeResult.workflowEvidence}”
                        </p>
                      )}
                    </section>

                    {activeResult.observedCapabilities.length > 0 && (
                      <section className="rounded-xl border border-purple-100 bg-white p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[#4C1D95]">
                          Existing digital features
                        </h3>
                        <ul className="mt-2 space-y-2">
                          {activeResult.observedCapabilities.map((capability, index) => (
                            <li key={`${capability.feature}-${index}`}>
                              <p className="break-words text-sm font-semibold text-[#14092A]">
                                {capability.feature}
                              </p>
                              <p className="mt-0.5 break-words text-xs leading-relaxed text-[#475569]">
                                {capability.evidence}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    <details className="group rounded-xl border border-purple-100 bg-purple-50/60">
                      <summary className="cursor-pointer p-4 text-sm font-semibold text-[#4C1D95]">
                        View full Exa-indexed source text
                      </summary>
                      <p className="whitespace-pre-wrap break-words border-t border-purple-100 px-4 py-3 text-sm leading-relaxed text-[#475569]">
                        {activeResult.sourceText || "No indexed source text was available."}
                      </p>
                    </details>
                  </div>

                  <div className="space-y-4">
                    <section className="rounded-xl border border-purple-100 bg-purple-50/60 p-4">
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[#4C1D95]">
                        <Globe2 className="h-4 w-4" />
                        Website and Exa result
                      </div>
                      <p className="mt-1 break-words text-sm font-semibold text-[#14092A]">
                        {activeResult.title}
                      </p>
                      <p className="mt-1 text-xs text-[#475569]">
                        {activeResult.officialWebsite ? "Confirmed as official" : "Official status not confirmed"}
                      </p>
                      <a
                        href={activeResult.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block break-all text-sm font-medium text-[#4C1D95] underline"
                      >
                        {activeResult.sourceUrl}
                      </a>
                    </section>

                    {(activeResult.location ||
                      activeResult.businessEmail ||
                      activeResult.phoneNumbers.length > 0 ||
                      activeResult.socialLinks.length > 0 ||
                      activeResult.contactMethods.length > 0) && (
                      <section className="rounded-xl border border-purple-100 bg-purple-50/60 p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[#4C1D95]">
                          Contact and location
                        </h3>
                        <div className="mt-2 space-y-2 text-sm text-[#14092A]">
                          {activeResult.location && (
                            <p className="flex items-start gap-2">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" />
                              <span className="break-words">{activeResult.location}</span>
                            </p>
                          )}
                          {activeResult.businessEmail && (
                            <p className="flex items-start gap-2 break-all">
                              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" />
                              <a href={`mailto:${activeResult.businessEmail}`} className="hover:underline">
                                {activeResult.businessEmail}
                              </a>
                            </p>
                          )}
                          {activeResult.phoneNumbers.map((phone) => (
                            <p key={phone} className="flex items-start gap-2 break-all">
                              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" />
                              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:underline">
                                {phone}
                              </a>
                            </p>
                          ))}
                          {activeResult.socialLinks.map((link) => (
                            <p key={link.url} className="flex items-start gap-2 break-all">
                              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" />
                              <a href={link.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                {link.platform}: {link.url}
                              </a>
                            </p>
                          ))}
                          {activeResult.contactMethods.map((method, index) => (
                            <p key={`${method}-${index}`} className="break-words text-xs text-[#475569]">
                              {method}
                            </p>
                          ))}
                        </div>
                      </section>
                    )}

                    {activeResult.productsServices.length > 0 && (
                      <section className="rounded-xl border border-purple-100 bg-white p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[#4C1D95]">
                          Products and services
                        </h3>
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {activeResult.productsServices.map((item, index) => (
                            <li
                              key={`${item}-${index}`}
                              className="max-w-full break-words rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs text-[#14092A]"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                </div>
              ) : (
                <section className="space-y-3 rounded-xl border border-purple-100 bg-purple-50/60 p-4">
                  <p className="text-sm font-semibold text-[#14092A]">
                    This older Lead Discovery draft was created before detailed search results were saved.
                    Run a new search and create a new draft to save its full result details here.
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#475569]">
                    {activeResultDraft.context.split(LEAD_DISCOVERY_RESULT_MARKER)[0].trim()}
                  </p>
                  {activeResultSource && (
                    <a
                      href={activeResultSource}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block break-all text-sm font-medium text-[#4C1D95] underline"
                    >
                      Open Exa source website
                    </a>
                  )}
                </section>
              )}
            </div>

            <footer className="flex shrink-0 justify-end border-t border-purple-100 bg-white p-3 sm:px-6">
              <button
                type="button"
                onClick={() => setActiveResultDraftId(null)}
                className="min-h-10 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2 text-sm font-semibold text-white"
              >
                Close results
              </button>
            </footer>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}
