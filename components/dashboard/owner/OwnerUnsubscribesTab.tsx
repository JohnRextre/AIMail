"use client";

import { useState } from "react";
import { ChevronDown, Search, ShieldCheck, UserX } from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import {
  OWNER_UNSUBSCRIBES,
  type UnsubscribeReason,
} from "../types";

type ReasonFilter = "All" | UnsubscribeReason;

const REASON_PILLS: ReasonFilter[] = [
  "All",
  "Unsubscribed",
  "Invalid / Bounced",
];

export function OwnerUnsubscribesTab() {
  const [search, setSearch] = useState("");
  const [reasonFilter, setReasonFilter] = useState<ReasonFilter>("All");
  const [showCount, setShowCount] = useState(10);
  const [page, setPage] = useState(1);

  const filtered = OWNER_UNSUBSCRIBES.filter((item) => {
    const matchSearch =
      item.email.toLowerCase().includes(search.toLowerCase()) ||
      item.company.toLowerCase().includes(search.toLowerCase());
    const matchReason =
      reasonFilter === "All" || item.reason === reasonFilter;
    return matchSearch && matchReason;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);

  const reset = () => setPage(1);

  const bouncedCount = OWNER_UNSUBSCRIBES.filter(
    (u) => u.reason === "Invalid / Bounced"
  ).length;
  const unsubCount = OWNER_UNSUBSCRIBES.filter(
    (u) => u.reason === "Unsubscribed"
  ).length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white shadow-lg shadow-purple-950/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <UserX className="h-5 w-5 text-purple-300" />
            <div>
              <p className="text-sm font-bold">Unsubscribes & Bounces</p>
              <p className="text-xs text-purple-300">
                All contacts who opted out or had delivery failures — permanently
                blocked from future sends.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              {unsubCount} Unsubscribed
            </span>
            <span className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              {bouncedCount} Bounced
            </span>
          </div>
        </div>
      </div>

      {/* Protection Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-purple-100 bg-purple-50/60 px-4 py-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
        <p className="text-xs text-[#475569]">
          <span className="font-semibold text-[#14092A]">Auto-Block Active:</span>{" "}
          All contacts below are automatically blocked from future campaigns and
          batch sends. No manual action needed.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search by email or company…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              reset();
            }}
            className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        {/* Show selector */}
        <div className="relative shrink-0">
          <select
            value={showCount}
            onChange={(e) => {
              setShowCount(Number(e.target.value));
              reset();
            }}
            className="appearance-none rounded-xl border border-purple-200 bg-white py-2 pl-3 pr-8 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          >
            {[5, 10, 20].map((n) => (
              <option key={n} value={n}>
                Show {n}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
        </div>
      </div>

      {/* Reason filter pills */}
      <div className="flex flex-wrap gap-2">
        {REASON_PILLS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setReasonFilter(r);
              reset();
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              reasonFilter === r
                ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm"
                : "bg-purple-50 text-[#475569] hover:bg-purple-100"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm">
        <table className="w-full min-w-[600px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="px-4 py-3">Contact Email</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Date Recorded</th>
              <th className="px-4 py-3">Protection Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-50">
            {pageItems.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                >
                  No entries match your search or filter.
                </td>
              </tr>
            ) : (
              pageItems.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-purple-50/30 transition-colors"
                >
                  <td className="px-4 py-3 text-[#14092A] font-medium">
                    {item.email}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">{item.company}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.reason === "Unsubscribed"
                          ? "bg-amber-100 text-amber-700 border border-amber-200"
                          : "bg-red-100 text-red-600 border border-red-200"
                      }`}
                    >
                      {item.reason}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#475569] text-xs">
                    {item.dateRecorded}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-[#6D28D9]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Auto-Blocked
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={filtered.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, filtered.length)}
        totalItems={filtered.length}
        itemLabel="contacts"
        onPageChange={setPage}
      />
    </div>
  );
}
