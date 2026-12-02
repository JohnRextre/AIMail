"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PaginationFooter } from "./PaginationFooter";
import type { QueueLogItem, QueueStatus } from "./types";

interface QueueLogsTabProps {
  logs: QueueLogItem[];
}

type StatusFilter = "All" | QueueStatus;

const STATUS_FILTERS: StatusFilter[] = [
  "All",
  "Approved / Queued",
  "Sent",
  "Failed",
];

const BATCH_FILTERS = [
  "All Batches",
  "9:00 AM Batch",
  "1:00 PM Batch",
  "4:00 PM Batch",
  "Manual Send",
] as const;

const SHOW_OPTIONS = [5, 10, 20] as const;

const STATUS_BADGE: Record<QueueStatus, string> = {
  "Approved / Queued": "border-purple-200 bg-purple-50 text-[#6D28D9]",
  Sent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Failed: "border-red-200 bg-red-50 text-red-700",
};

export function QueueLogsTab({ logs }: QueueLogsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [batchFilter, setBatchFilter] = useState<string>("All Batches");
  const [showLimit, setShowLimit] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const filteredLogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return logs.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      if (!matchesStatus) return false;

      const matchesBatch =
        batchFilter === "All Batches" || item.scheduledBatch === batchFilter;
      if (!matchesBatch) return false;

      if (!query) return true;
      return (
        item.recipient.toLowerCase().includes(query) ||
        item.company.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.subject.toLowerCase().includes(query)
      );
    });
  }, [logs, searchQuery, statusFilter, batchFilter]);

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / showLimit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * showLimit;
  const visibleLogs = filteredLogs.slice(startIndex, startIndex + showLimit);
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(startIndex + visibleLogs.length, totalItems);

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
            <h2 className="text-xl font-bold text-white">Queue &amp; Logs</h2>
            <p className="mt-1 text-sm text-purple-200/80">
              Track approved emails waiting for their batch, sent messages, and
              failed deliveries.
            </p>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">
            {logs.length} Total Logged Emails
          </span>
        </div>
      </div>

      {/* Toolbar: Search, Status Pills, Batch Dropdown & Show Selector */}
      <div className="space-y-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search recipient, company, or subject..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-2 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14092A]">
              <span>Batch:</span>
              <select
                value={batchFilter}
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                {BATCH_FILTERS.map((batch) => (
                  <option key={batch} value={batch}>
                    {batch}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14092A]">
              <span>Show:</span>
              <select
                value={showLimit}
                onChange={(e) => {
                  setShowLimit(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                {SHOW_OPTIONS.map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {STATUS_FILTERS.map((option) => {
            const isActive = statusFilter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setStatusFilter(option);
                  setCurrentPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm shadow-purple-600/20"
                    : "border border-purple-200 bg-white text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-purple-100 bg-purple-50/70 text-xs uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-4 py-3 font-semibold">Recipient</th>
                <th className="px-4 py-3 font-semibold">Company</th>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Scheduled Batch</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-100/70">
              {visibleLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-[#475569]"
                  >
                    No emails match this search or filter yet.
                  </td>
                </tr>
              ) : (
                visibleLogs.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8FF]/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#14092A]">
                        {row.recipient}
                      </div>
                      <div className="text-xs text-[#475569]">{row.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#14092A]">
                      {row.company}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-xs text-[#475569]">
                      {row.subject}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-[#14092A]">
                      {row.scheduledBatch}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE[row.status]
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Numbered Pagination Footer */}
      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        totalItems={totalItems}
        itemLabel="emails"
        onPageChange={(page) => setCurrentPage(page)}
      />
    </div>
  );
}
