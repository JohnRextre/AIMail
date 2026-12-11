"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, Eye, Search, X } from "lucide-react";
import { PaginationFooter } from "./PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import type { QueueLogItem, QueueStatus } from "./types";
import type { AccountActivity } from "./SettingsTab";
import { AccountActivityTab } from "./AccountActivityTab";

interface QueueLogsTabProps {
  logs: QueueLogItem[];
  accountActivity: AccountActivity[];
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

const BATCH_OPTIONS: OwnerSelectOption<string>[] = BATCH_FILTERS.map((batch) => ({
  value: batch,
  label: batch,
}));

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

const STATUS_BADGE: Record<QueueStatus, string> = {
  "Approved / Queued": "border-purple-200 bg-purple-50 text-[#6D28D9]",
  Sent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Failed: "border-red-200 bg-red-50 text-red-700",
};

export function QueueLogsTab({ logs, accountActivity }: QueueLogsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [batchFilter, setBatchFilter] = useState<string>("All Batches");
  const [showLimit, setShowLimit] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeLog, setActiveLog] = useState<QueueLogItem | null>(null);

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
            <h2 className="text-xl font-bold text-white">Activity Logs</h2>
            <p className="mt-1 text-sm text-purple-200/80">
              History of email activity and changes to your employee account.
            </p>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">
            {logs.length + accountActivity.length} Total Activities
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
            <OwnerSelect
              value={batchFilter}
              options={BATCH_OPTIONS}
              onChange={(value) => {
                setBatchFilter(value);
                setCurrentPage(1);
              }}
              ariaLabel={`Batch: ${batchFilter}`}
              prefix="Batch:"
              containerClassName="w-[184px]"
            />
            <OwnerSelect
              value={showLimit}
              options={SHOW_OPTIONS}
              onChange={(value) => {
                setShowLimit(value);
                setCurrentPage(1);
              }}
              ariaLabel={`Show ${showLimit} queue logs`}
              containerClassName="w-[132px]"
            />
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
                aria-pressed={isActive}
                onClick={() => {
                  setStatusFilter(option);
                  setCurrentPage(1);
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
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
                <th className="px-4 py-3 text-right font-semibold">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-100/70">
              {visibleLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-[#475569]"
                  >
                    No emails match this search or filter yet.
                  </td>
                </tr>
              ) : (
                visibleLogs.map((row) => (
                  <tr key={row.id} onClick={() => setActiveLog(row)} className="cursor-pointer hover:bg-[#FAF8FF]/70">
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
                    <td className="px-4 py-3.5 text-right">
                      <button type="button" onClick={(event) => { event.stopPropagation(); setActiveLog(row); }} aria-label={`View details for ${row.recipient}`} className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50">
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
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

      <AccountActivityTab activity={accountActivity} />

      {activeLog && typeof document !== "undefined" ? createPortal((
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white sm:p-6">
              <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200">Activity detail</p><h2 className="mt-1 text-2xl font-bold">{activeLog.recipient}</h2><p className="mt-2 text-sm text-purple-200/80">{activeLog.company}</p></div>
              <button type="button" onClick={() => setActiveLog(null)} aria-label="Close details" className="rounded-xl p-2 text-purple-200 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm sm:grid-cols-2"><div><p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Recipient</p><p className="mt-1 font-semibold text-[#14092A]">{activeLog.recipient}</p><p className="text-[#475569]">{activeLog.email}</p></div><div><p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Company</p><p className="mt-1 font-semibold text-[#14092A]">{activeLog.company}</p></div></div>
              <div className="flex flex-wrap items-center gap-2 text-xs"><span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-3 py-1.5 font-semibold text-[#6D28D9]"><Clock className="h-3.5 w-3.5" />{activeLog.scheduledBatch} • {activeLog.timestamp ?? (activeLog.status === "Sent" ? "Sent at 9:04 AM" : activeLog.status === "Failed" ? "Attempted at 9:04 AM" : "Waiting for batch")}</span><span className={`rounded-full border px-3 py-1.5 font-semibold ${STATUS_BADGE[activeLog.status]}`}>{activeLog.status}</span></div>
              {activeLog.status === "Failed" && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span className="font-semibold">Failure reason:</span> {activeLog.failureReason ?? "Mailbox full / Bounced"}</p>}
              <div><p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Subject Line</p><p className="mt-1 text-base font-bold text-[#14092A]">{activeLog.subject}</p></div>
              <div><p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Email Message</p><div className="mt-2 whitespace-pre-wrap rounded-2xl border border-purple-100 bg-white p-4 text-sm leading-relaxed text-[#475569]">{activeLog.body ?? "No message body was recorded for this activity."}</div></div>
            </div>
          </div>
        </div>
      ), document.body) : null}
    </div>
  );
}
