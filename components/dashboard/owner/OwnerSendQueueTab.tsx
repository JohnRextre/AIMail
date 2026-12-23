"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Search,
  Send,
  UserCheck,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import type { OwnerPendingDraftItem, QueueLogItem } from "../types";
import { OwnerSelect, type OwnerSelectOption } from "./OwnerSelect";
import { OwnerActivityDetailsModal } from "./OwnerActivityDetailsModal";
import { sanitizeRichTextHTML } from "../EditDraftModal";

type BatchFilter =
  | "All"
  | "9:00 AM Batch"
  | "1:00 PM Batch"
  | "4:00 PM Batch"
  | "Manual Send";

type SortFilter =
  | "newest"
  | "oldest"
  | "email"
  | "company";

type WaitingFilter =
  | "all"
  | "under-24h"
  | "1-3-days"
  | "3-plus-days";

const BATCH_FILTERS: BatchFilter[] = [
  "All",
  "9:00 AM Batch",
  "1:00 PM Batch",
  "4:00 PM Batch",
  "Manual Send",
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

const BATCH_OPTIONS: OwnerSelectOption<BatchFilter>[] = BATCH_FILTERS.map(
  (batch) => ({ value: batch, label: batch })
);

const SORT_OPTIONS: OwnerSelectOption<SortFilter>[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "email", label: "Email A-Z" },
  { value: "company", label: "Company A-Z" },
];

const WAITING_OPTIONS: OwnerSelectOption<WaitingFilter>[] = [
  { value: "all", label: "All waiting" },
  { value: "under-24h", label: "Under 24h" },
  { value: "1-3-days", label: "1–3 days" },
  { value: "3-plus-days", label: "3+ days" },
];

type SendQueueSection = "queued" | "pending";

function formatWaitingDuration(createdAt: string): string {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return "Waiting";
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - created.getTime()) / 60000));
  if (elapsedMinutes < 60) return `${elapsedMinutes}m`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}h`;
  return `${Math.floor(elapsedHours / 24)}d`;
}

function getWaitingAgeHours(createdAt: string): number | null {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return null;
  return Math.max(0, (Date.now() - created.getTime()) / 3600000);
}

function PendingDraftDetailsModal({
  draft,
  onClose,
}: {
  draft: OwnerPendingDraftItem;
  onClose: () => void;
}) {
  const bodyHtml = draft.bodyHtml?.trim()
    ? sanitizeRichTextHTML(draft.bodyHtml)
    : "";
  const modal = (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:p-4">
      <button type="button" aria-label="Close pending draft details" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pending-draft-title"
        className="owner-portal-dialog relative z-10 flex h-dvh w-full flex-col overflow-hidden border border-purple-200 bg-white shadow-2xl sm:h-[min(760px,calc(100dvh-2rem))] sm:w-[min(760px,calc(100dvw-2rem))] sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-purple-100 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6D28D9]">Email draft preview</p>
            <h2 id="pending-draft-title" className="mt-1 text-lg font-bold text-[#14092A]">{draft.name}</h2>
            <p className="mt-1 text-sm text-[#64748B]">{draft.email}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-[#64748B] hover:bg-purple-50"><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          <div className="draft-email-paper owner-draft-email-paper rounded-none border border-slate-200 p-4 sm:rounded-2xl sm:p-6">
            <dl className="space-y-2 border-b border-slate-200 pb-4 text-xs">
              <div className="flex gap-2">
                <dt className="w-14 shrink-0 text-[#64748B]">From</dt>
                <dd className="text-[#14092A]">hello@fsudolab.com</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-14 shrink-0 text-[#64748B]">To</dt>
                <dd className="break-all text-[#14092A]">{draft.name} &lt;{draft.email}&gt;</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-14 shrink-0 text-[#64748B]">Subject</dt>
                <dd className="break-words font-semibold text-[#14092A]">{draft.subject || "(No subject)"}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-slate-200 py-3 text-[11px] text-[#64748B]">
              <span><strong className="font-semibold text-[#475569]">Company:</strong> {draft.company || "No company"}</span>
              <span><strong className="font-semibold text-[#475569]">Campaign:</strong> {draft.campaignName}</span>
              <span><strong className="font-semibold text-[#475569]">Waiting:</strong> {formatWaitingDuration(draft.createdAt)}</span>
            </div>
            <div className="draft-email-preview min-h-72 py-5 text-sm leading-7 text-[#14092A]">
              {bodyHtml ? (
                <div dangerouslySetInnerHTML={{ __html: bodyHtml }} />
              ) : (
                <div className="whitespace-pre-wrap">{draft.body || "(No email body)"}</div>
              )}
            </div>
          </div>
        </div>
        <div className="shrink-0 border-t border-purple-100 px-4 py-3 sm:px-6 sm:py-4">
          <button type="button" onClick={onClose} className="w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-sm font-semibold text-white">Close</button>
        </div>
      </section>
    </div>
  );
  return typeof document === "undefined" ? null : createPortal(modal, document.body);
}

export function OwnerSendQueueTab({
  queuedItems,
  pendingDrafts,
  initialSection,
}: {
  queuedItems: QueueLogItem[];
  pendingDrafts: OwnerPendingDraftItem[];
  initialSection: SendQueueSection;
}) {
  const [section, setSection] = useState<SendQueueSection>(initialSection);
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState<BatchFilter>("All");
  const [sortFilter, setSortFilter] = useState<SortFilter>("newest");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [activeItem, setActiveItem] = useState<QueueLogItem | null>(null);
  const [pendingSearch, setPendingSearch] = useState("");
  const [pendingWaitingFilter, setPendingWaitingFilter] =
    useState<WaitingFilter>("all");
  const [pendingSortFilter, setPendingSortFilter] =
    useState<SortFilter>("newest");
  const [pendingShowCount, setPendingShowCount] = useState(5);
  const [pendingPage, setPendingPage] = useState(1);
  const [activePendingDraft, setActivePendingDraft] =
    useState<OwnerPendingDraftItem | null>(null);

  const query = search.trim().toLowerCase();
  const filtered = queuedItems.filter((item) => {
    const matchesSearch =
      !query ||
      [item.recipient, item.email, item.company, item.subject].some((value) =>
        value.toLowerCase().includes(query)
      );
    const matchesBatch =
      batchFilter === "All" || item.scheduledBatch === batchFilter;
    return matchesSearch && matchesBatch;
  });
  const sorted = [...filtered].sort((a, b) => {
    if (sortFilter === "email") return a.email.localeCompare(b.email);
    if (sortFilter === "company") return a.company.localeCompare(b.company);
    const aTime = new Date(a.sortAt ?? a.timestamp ?? "").getTime();
    const bTime = new Date(b.sortAt ?? b.timestamp ?? "").getTime();
    return sortFilter === "oldest" ? aTime - bTime : bTime - aTime;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = sorted.slice(start, start + showCount);

  const pendingQuery = pendingSearch.trim().toLowerCase();
  const filteredPendingDrafts = pendingDrafts.filter((draft) => {
    const matchesSearch =
      !pendingQuery ||
      [draft.name, draft.email, draft.company, draft.subject, draft.campaignName]
        .some((value) => value.toLowerCase().includes(pendingQuery));
    const waitingAge = getWaitingAgeHours(draft.createdAt);
    const matchesWaiting =
      pendingWaitingFilter === "all" ||
      (waitingAge !== null &&
        (pendingWaitingFilter === "under-24h"
          ? waitingAge < 24
          : pendingWaitingFilter === "1-3-days"
            ? waitingAge >= 24 && waitingAge < 72
            : waitingAge >= 72));
    return matchesSearch && matchesWaiting;
  });
  const sortedPendingDrafts = [...filteredPendingDrafts].sort((a, b) => {
    if (pendingSortFilter === "email") return a.email.localeCompare(b.email);
    if (pendingSortFilter === "company") {
      return a.company.localeCompare(b.company);
    }
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return pendingSortFilter === "oldest" ? aTime - bTime : bTime - aTime;
  });
  const pendingTotalPages = Math.max(
    1,
    Math.ceil(sortedPendingDrafts.length / pendingShowCount)
  );
  const safePendingPage = Math.min(pendingPage, pendingTotalPages);
  const pendingStart = (safePendingPage - 1) * pendingShowCount;
  const pendingPageItems = sortedPendingDrafts.slice(
    pendingStart,
    pendingStart + pendingShowCount
  );

  const resetPage = () => setPage(1);

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
              <Send className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                Owner workspace
              </p>
              <h2 className="mt-1 text-lg font-bold sm:text-xl">Send Queue</h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                Review approved emails waiting for their scheduled batches.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:ml-auto">
            <CheckCircle2 className="h-3.5 w-3.5 text-purple-200" />
            {queuedItems.length} approved &amp; queued
          </span>
        </div>
      </header>

      <div role="tablist" aria-label="Send queue sections" className="grid grid-cols-2 gap-2 rounded-2xl border border-purple-100 bg-white p-2 shadow-sm">
        <button
          type="button"
          role="tab"
          aria-selected={section === "queued"}
          onClick={() => setSection("queued")}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
            section === "queued"
              ? "bg-[#1B1030] text-white"
              : "text-[#475569] hover:bg-purple-50"
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Approved &amp; Queued
          <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px]">{queuedItems.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "pending"}
          onClick={() => setSection("pending")}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
            section === "pending"
              ? "bg-[#1B1030] text-white"
              : "text-[#475569] hover:bg-purple-50"
          }`}
        >
          <Clock className="h-4 w-4" />
          Waiting for Check
          <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px]">{pendingDrafts.length}</span>
        </button>
      </div>

      {section === "queued" && (
        <>
      <section aria-label="Filter send queue" className="space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_180px_180px_132px]">
          <div className="relative min-w-0 col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search recipient, company, or subject…"
              className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <OwnerSelect
            value={batchFilter}
            options={BATCH_OPTIONS}
            onChange={(value) => {
              setBatchFilter(value);
              resetPage();
            }}
            ariaLabel="Filter queue by batch"
            prefix="Filter:"
            containerClassName="w-full"
            portalOptions
            variant="dark"
          />
          <OwnerSelect
            value={sortFilter}
            options={SORT_OPTIONS}
            onChange={(value) => {
              setSortFilter(value);
              resetPage();
            }}
            ariaLabel="Sort queue items"
            prefix="Sort:"
            containerClassName="w-full"
            portalOptions
            variant="dark"
          />
          <OwnerSelect
            value={showCount}
            options={SHOW_OPTIONS}
            onChange={(value) => {
              setShowCount(value);
              resetPage();
            }}
            ariaLabel={`Show ${showCount} queue items`}
            containerClassName="w-full col-span-2 lg:col-span-1"
            portalOptions
          />
        </div>
      </section>

      {pageItems.length === 0 ? (
        <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#64748B] shadow-sm">
          No queued emails match your search or batch filter.
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((item) => (
            <article
              key={item.id}
              onClick={() => setActiveItem(item)}
              className="cursor-pointer rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition hover:border-purple-200 hover:shadow-md sm:flex sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-bold text-[#14092A]">
                    {item.recipient}
                  </span>
                  <span className="break-all text-xs text-[#475569]">
                    ({item.email})
                  </span>
                  <span className="text-xs font-medium text-[#14092A]">
                    · {item.company}
                  </span>
                  <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-medium text-[#6D28D9]">
                    {item.scheduledBatch}
                  </span>
                </div>
                <p className="break-words text-xs text-[#475569]">
                  <span className="font-semibold text-[#14092A]">
                    Subject:
                  </span>{" "}
                  {item.subject}
                </p>
              </div>
              <button
                type="button"
                aria-label={`View ${item.recipient} queue details`}
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveItem(item);
                }}
                className="owner-open-details-action mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100 sm:mt-0 sm:w-auto"
              >
                View
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </article>
          ))}
        </div>
      )}

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={filtered.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, filtered.length)}
        totalItems={filtered.length}
        itemLabel="queued emails"
        onPageChange={setPage}
      />
        </>
      )}

      {section === "pending" && (
        <section aria-label="Pending drafts waiting for employee review" className="space-y-4">
          <div className="grid w-[calc(100%+12px)] -ml-1.5 grid-cols-[164px_minmax(0,1fr)] gap-[9px] sm:w-full sm:ml-0 lg:grid-cols-[minmax(0,1fr)_180px_180px_132px]">
            <div className="relative min-w-0 col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={pendingSearch}
                onChange={(event) => {
                  setPendingSearch(event.target.value);
                  setPendingPage(1);
                }}
                placeholder="Search draft, company, campaign, or subject…"
                className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
            <OwnerSelect
              value={pendingWaitingFilter}
              options={WAITING_OPTIONS}
              onChange={(value) => {
                setPendingWaitingFilter(value);
                setPendingPage(1);
              }}
              ariaLabel="Filter pending drafts by waiting time"
              prefix="Waiting:"
              containerClassName="w-full"
              portalOptions
              variant="dark"
            />
            <OwnerSelect
              value={pendingSortFilter}
              options={SORT_OPTIONS}
              onChange={(value) => {
                setPendingSortFilter(value);
                setPendingPage(1);
              }}
              ariaLabel="Sort pending drafts"
              prefix="Sort:"
              containerClassName="w-full"
              portalOptions
              variant="dark"
            />
            <OwnerSelect
              value={pendingShowCount}
              options={SHOW_OPTIONS}
              onChange={(value) => {
                setPendingShowCount(value);
                setPendingPage(1);
              }}
              ariaLabel={`Show ${pendingShowCount} pending drafts`}
              containerClassName="col-span-2 min-w-0 w-full lg:col-span-1"
              portalOptions
            />
          </div>

          {pendingPageItems.length === 0 ? (
            <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#64748B] shadow-sm">
              No pending drafts match your search or waiting filter.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingPageItems.map((draft) => (
                <article
                  key={draft.id}
                  className="rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)] sm:flex sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#14092A]">{draft.name}</span>
                      <span className="break-all text-xs text-[#475569]">({draft.email})</span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                        Waiting {formatWaitingDuration(draft.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#475569]">
                      <span className="font-semibold text-[#14092A]">{draft.company || "No company"}</span>
                      {" · "}
                      {draft.campaignName}
                    </p>
                    <p className="mt-1 break-words text-xs text-[#64748B]">
                      <span className="font-semibold text-[#475569]">Subject:</span> {draft.subject || "No subject"}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6D28D9]">
                      <UserCheck className="h-3.5 w-3.5" />
                      Employee review
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePendingDraft(draft)}
                    className="owner-open-details-action mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100 sm:mt-0 sm:w-auto"
                  >
                    View
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </article>
              ))}
            </div>
          )}

          <PaginationFooter
            currentPage={safePendingPage}
            totalPages={pendingTotalPages}
            startItem={filteredPendingDrafts.length === 0 ? 0 : pendingStart + 1}
            endItem={Math.min(pendingStart + pendingShowCount, filteredPendingDrafts.length)}
            totalItems={filteredPendingDrafts.length}
            itemLabel="pending drafts"
            onPageChange={setPendingPage}
          />
        </section>
      )}

      {activeItem && (
        <OwnerActivityDetailsModal
          item={activeItem}
          eyebrow="Queue item detail"
          onClose={() => setActiveItem(null)}
        />
      )}
      {activePendingDraft && (
        <PendingDraftDetailsModal
          draft={activePendingDraft}
          onClose={() => setActivePendingDraft(null)}
        />
      )}
    </div>
  );
}
