"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Search, Send } from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { INITIAL_QUEUE_LOGS, type QueueLogItem } from "../types";
import { OwnerSelect, type OwnerSelectOption } from "./OwnerSelect";
import { OwnerActivityDetailsModal } from "./OwnerActivityDetailsModal";

type BatchFilter =
  | "All"
  | "9:00 AM Batch"
  | "1:00 PM Batch"
  | "4:00 PM Batch"
  | "Manual Send";

const QUEUED_ITEMS = INITIAL_QUEUE_LOGS.filter(
  (item) => item.status === "Approved / Queued"
);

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

export function OwnerSendQueueTab() {
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState<BatchFilter>("All");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [activeItem, setActiveItem] = useState<QueueLogItem | null>(null);

  const query = search.trim().toLowerCase();
  const filtered = QUEUED_ITEMS.filter((item) => {
    const matchesSearch =
      !query ||
      [item.recipient, item.email, item.company, item.subject].some((value) =>
        value.toLowerCase().includes(query)
      );
    const matchesBatch =
      batchFilter === "All" || item.scheduledBatch === batchFilter;
    return matchesSearch && matchesBatch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);

  const countForBatch = (batch: BatchFilter) =>
    batch === "All"
      ? QUEUED_ITEMS.length
      : QUEUED_ITEMS.filter((item) => item.scheduledBatch === batch).length;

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
            {QUEUED_ITEMS.length} approved &amp; queued
          </span>
        </div>
      </header>

      <section aria-label="Filter send queue" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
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
            value={showCount}
            options={SHOW_OPTIONS}
            onChange={(value) => {
              setShowCount(value);
              resetPage();
            }}
            ariaLabel={`Show ${showCount} queue items`}
            containerClassName="w-[132px]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {BATCH_FILTERS.map((batch) => {
            const isActive = batchFilter === batch;
            return (
              <button
                key={batch}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setBatchFilter(batch);
                  resetPage();
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {batch}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                    isActive
                      ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                      : "bg-purple-50 text-[#6D28D9]"
                  }`}
                >
                  {countForBatch(batch)}
                </span>
              </button>
            );
          })}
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

      {activeItem && (
        <OwnerActivityDetailsModal
          item={activeItem}
          eyebrow="Queue item detail"
          onClose={() => setActiveItem(null)}
        />
      )}
    </div>
  );
}
