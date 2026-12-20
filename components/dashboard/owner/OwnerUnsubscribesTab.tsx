"use client";

import { useState } from "react";
import { Activity, Search, ShieldCheck, UserX } from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "./OwnerSelect";
import type { UnsubscribeItem, UnsubscribeReason } from "../types";

type ReasonFilter = "All" | UnsubscribeReason;
type SortFilter = "newest" | "oldest" | "email" | "company";

const REASON_FILTERS: ReasonFilter[] = [
  "All",
  "Unsubscribed",
  "Invalid / Bounced",
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

const SORT_OPTIONS: OwnerSelectOption<SortFilter>[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "email", label: "Email A–Z" },
  { value: "company", label: "Company A–Z" },
];

const REASON_STYLES: Record<UnsubscribeReason, string> = {
  Unsubscribed: "border-amber-200 bg-amber-100 text-amber-700",
  "Invalid / Bounced": "border-red-200 bg-red-100 text-red-600",
};

export function OwnerUnsubscribesTab({
  blockedContacts,
}: {
  blockedContacts: UnsubscribeItem[];
}) {
  const [search, setSearch] = useState("");
  const [reasonFilter, setReasonFilter] = useState<ReasonFilter>("All");
  const [showCount, setShowCount] = useState(10);
  const [sortFilter, setSortFilter] = useState<SortFilter>("newest");
  const [page, setPage] = useState(1);

  const query = search.trim().toLowerCase();
  const filtered = blockedContacts.filter((item) => {
    const matchesSearch =
      item.email.toLowerCase().includes(query) ||
      item.company.toLowerCase().includes(query);
    const matchesReason =
      reasonFilter === "All" || item.reason === reasonFilter;
    return matchesSearch && matchesReason;
  });

  const sorted = [...filtered].sort((left, right) => {
    if (sortFilter === "newest" || sortFilter === "oldest") {
      const dateDifference =
        Date.parse(left.dateRecorded) - Date.parse(right.dateRecorded);
      return (sortFilter === "newest" ? -dateDifference : dateDifference) ||
        left.email.localeCompare(right.email);
    }

    const firstValue = sortFilter === "email" ? left.email : left.company;
    const secondValue = sortFilter === "email" ? right.email : right.company;
    return firstValue.localeCompare(secondValue) || left.email.localeCompare(right.email);
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = sorted.slice(start, start + showCount);

  const countForReason = (reason: ReasonFilter) =>
    reason === "All"
      ? blockedContacts.length
      : blockedContacts.filter((item) => item.reason === reason).length;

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
              <UserX className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                Owner workspace
              </p>
              <h2 className="mt-1 text-lg font-bold sm:text-xl">
                Unsubscribes &amp; Bounces
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                Keep opted-out and undeliverable contacts protected from future
                email sends.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:ml-auto">
            <Activity className="h-3.5 w-3.5 text-purple-200" />
            {blockedContacts.length} protected contacts
          </span>
        </div>
      </header>

      <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-purple-50/60 px-4 py-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#14092A]">
            Protection is active
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
            These contacts are automatically blocked from future campaigns and
            batch sends. No manual action is needed.
          </p>
        </div>
      </div>

      <section aria-label="Filter blocked contacts" className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_132px_208px]">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search by email or company…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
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
            ariaLabel={`Show ${showCount} contacts`}
            containerClassName="w-full"
          />
          <OwnerSelect
            value={sortFilter}
            options={SORT_OPTIONS}
            onChange={(value) => {
              setSortFilter(value);
              resetPage();
            }}
            ariaLabel={`Sort contacts by ${SORT_OPTIONS.find((option) => option.value === sortFilter)?.label ?? sortFilter}`}
            prefix="Sort:"
            containerClassName="w-full"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {REASON_FILTERS.map((reason) => {
            const isActive = reasonFilter === reason;
            return (
              <button
                key={reason}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setReasonFilter(reason);
                  resetPage();
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {reason}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                    isActive
                      ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                      : "bg-purple-50 text-[#6D28D9]"
                  }`}
                >
                  {countForReason(reason)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#94A3B8] shadow-sm">
            No entries match your search or filter.
          </div>
        ) : (
          pageItems.map((item) => (
            <article
              key={item.id}
              className="rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all text-sm font-bold text-[#14092A]">
                    {item.email}
                  </p>
                  <p className="mt-1 truncate text-xs text-[#64748B]">
                    {item.company}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${REASON_STYLES[item.reason]}`}
                >
                  {item.reason}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-purple-50 pt-3 text-xs">
                <span className="text-[#64748B]">
                  Recorded {item.dateRecorded}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    item.protected ? "text-[#6D28D9]" : "text-amber-700"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {item.protected ? "Auto-Blocked" : "Review Required"}
                </span>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="bg-purple-50/70 text-xs font-semibold text-[#475569]">
                <th className="whitespace-nowrap px-4 py-3">Contact Email</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Reason</th>
                <th className="whitespace-nowrap px-4 py-3">Date Recorded</th>
                <th className="whitespace-nowrap px-4 py-3">
                  Protection Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-[#64748B]"
                  >
                    No entries match your search or filter.
                  </td>
                </tr>
              ) : (
                pageItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-purple-50/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#14092A]">
                      {item.email}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#14092A]">
                      {item.company}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold ${REASON_STYLES[item.reason]}`}
                      >
                        {item.reason}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#475569]">
                      {item.dateRecorded}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          item.protected ? "text-[#6D28D9]" : "text-amber-700"
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {item.protected ? "Auto-Blocked" : "Review Required"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={sorted.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, sorted.length)}
        totalItems={sorted.length}
        itemLabel="contacts"
        onPageChange={setPage}
      />
    </div>
  );
}
