"use client";

import { useState } from "react";
import { ChevronDown, ListChecks, Search } from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import {
  OWNER_QUEUE_LOGS,
  type OwnerQueueStatus,
} from "../types";

type StatusFilter = "All" | OwnerQueueStatus;
type BatchFilter =
  | "All Batches"
  | "9:00 AM Batch"
  | "1:00 PM Batch"
  | "4:00 PM Batch"
  | "Manual Send";

const STATUS_PILLS: StatusFilter[] = [
  "All",
  "Approved / Queued",
  "Sent",
  "Failed",
];

const STATUS_STYLES: Record<OwnerQueueStatus, string> = {
  "Approved / Queued":
    "bg-purple-100 text-[#6D28D9] border border-purple-200",
  Sent: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  Failed: "bg-red-100 text-red-600 border border-red-200",
};

export function OwnerQueueLogsTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [batchFilter, setBatchFilter] =
    useState<BatchFilter>("All Batches");
  const [showCount, setShowCount] = useState(10);
  const [page, setPage] = useState(1);

  const filtered = OWNER_QUEUE_LOGS.filter((log) => {
    const matchSearch =
      log.recipient.toLowerCase().includes(search.toLowerCase()) ||
      log.company.toLowerCase().includes(search.toLowerCase()) ||
      log.campaign.toLowerCase().includes(search.toLowerCase()) ||
      log.checkedBy.toLowerCase().includes(search.toLowerCase()) ||
      log.email.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === "All" || log.status === statusFilter;
    const matchBatch =
      batchFilter === "All Batches" ||
      log.scheduledBatch === batchFilter;
    return matchSearch && matchStatus && matchBatch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);

  const reset = () => setPage(1);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white shadow-lg shadow-purple-950/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex items-center gap-3">
          <ListChecks className="h-5 w-5 text-purple-300" />
          <div>
            <p className="text-sm font-bold">Queue & Sending Logs</p>
            <p className="text-xs text-purple-300">
              Every email queued, sent, or failed — across all campaigns and
              team members.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search recipient, company, campaign, or checker…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              reset();
            }}
            className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        {/* Batch dropdown */}
        <div className="relative shrink-0">
          <select
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value as BatchFilter);
              reset();
            }}
            className="appearance-none rounded-xl border border-purple-200 bg-white py-2 pl-3 pr-8 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          >
            {(
              [
                "All Batches",
                "9:00 AM Batch",
                "1:00 PM Batch",
                "4:00 PM Batch",
                "Manual Send",
              ] as BatchFilter[]
            ).map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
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

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_PILLS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatusFilter(s);
              reset();
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              statusFilter === s
                ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm"
                : "bg-purple-50 text-[#475569] hover:bg-purple-100"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm">
        <table className="w-full min-w-[800px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="px-4 py-3">Recipient</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Checked By</th>
              <th className="px-4 py-3">Scheduled Batch</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-50">
            {pageItems.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                >
                  No log entries match your search or filter.
                </td>
              </tr>
            ) : (
              pageItems.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-purple-50/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#14092A]">
                      {log.recipient}
                    </p>
                    <p className="text-[11px] text-[#475569]">{log.email}</p>
                  </td>
                  <td className="px-4 py-3 text-[#475569]">{log.company}</td>
                  <td className="px-4 py-3 text-[#475569] text-[12px] leading-snug">
                    {log.campaign}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {log.checkedBy}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {log.scheduledBatch}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[log.status]}`}
                    >
                      {log.status}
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
        itemLabel="log entries"
        onPageChange={setPage}
      />
    </div>
  );
}
