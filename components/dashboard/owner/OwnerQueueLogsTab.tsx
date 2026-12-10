"use client";

import { useState } from "react";
import { Activity, ArrowUpRight, ListChecks, Search } from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "./OwnerSelect";
import { OwnerActivityDetailsModal } from "./OwnerActivityDetailsModal";
import type { QueueLogItem, QueueStatus } from "../types";

type StatusFilter = "All" | QueueStatus;
type BatchFilter =
  | "All Batches"
  | "9:00 AM Batch"
  | "1:00 PM Batch"
  | "4:00 PM Batch"
  | "Manual Send";

const STATUS_FILTERS: StatusFilter[] = [
  "All",
  "Approved / Queued",
  "Sent",
  "Failed",
];

const BATCH_OPTIONS: OwnerSelectOption<BatchFilter>[] = [
  { value: "All Batches", label: "All Batches" },
  { value: "9:00 AM Batch", label: "9:00 AM Batch" },
  { value: "1:00 PM Batch", label: "1:00 PM Batch" },
  { value: "4:00 PM Batch", label: "4:00 PM Batch" },
  { value: "Manual Send", label: "Manual Send" },
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

const STATUS_STYLES: Record<QueueStatus, string> = {
  "Approved / Queued": "border-purple-200 bg-purple-50 text-[#6D28D9]",
  Sent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Failed: "border-red-200 bg-red-50 text-red-700",
};

export function OwnerQueueLogsTab({ logs }: { logs: QueueLogItem[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [batchFilter, setBatchFilter] = useState<BatchFilter>("All Batches");
  const [showCount, setShowCount] = useState(10);
  const [page, setPage] = useState(1);
  const [activeLog, setActiveLog] = useState<QueueLogItem | null>(null);

  const query = search.trim().toLowerCase();
  const filtered = logs.filter((log) => {
    const matchesSearch =
      !query ||
      log.recipient.toLowerCase().includes(query) ||
      log.email.toLowerCase().includes(query) ||
      log.company.toLowerCase().includes(query) ||
      log.subject.toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "All" || log.status === statusFilter;
    const matchesBatch =
      batchFilter === "All Batches" || log.scheduledBatch === batchFilter;
    return matchesSearch && matchesStatus && matchesBatch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);

  const countForStatus = (status: StatusFilter) =>
    status === "All"
      ? logs.length
      : logs.filter((log) => log.status === status).length;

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
              <ListChecks className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                Owner workspace
              </p>
              <h2 className="mt-1 text-lg font-bold sm:text-xl">
                Activity Logs
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                Review email subjects, recipients, and scheduled batches.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:ml-auto">
            <Activity className="h-3.5 w-3.5 text-purple-200" />
            {logs.length} log entries
          </span>
        </div>
      </header>

      <section
        aria-label="Filter activity logs"
        className="space-y-3"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
              className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_132px] items-center gap-3 sm:flex sm:justify-end">
            <OwnerSelect
              value={batchFilter}
              options={BATCH_OPTIONS}
              onChange={(value) => {
                setBatchFilter(value);
                resetPage();
              }}
              ariaLabel={`Batch: ${batchFilter}`}
              prefix="Batch:"
              containerClassName="min-w-0 w-full sm:w-[184px]"
            />
            <OwnerSelect
              value={showCount}
              options={SHOW_OPTIONS}
              onChange={(value) => {
                setShowCount(value);
                resetPage();
              }}
              ariaLabel={`Show ${showCount} logs`}
              containerClassName="w-[132px]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((status) => {
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setStatusFilter(status);
                  resetPage();
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {status}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                    isActive
                      ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                      : "bg-purple-50 text-[#6D28D9]"
                  }`}
                >
                  {countForStatus(status)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#94A3B8] shadow-sm">
            No log entries match your search or filters.
          </div>
        ) : (
          pageItems.map((log) => (
            <article
              key={log.id}
              onClick={() => setActiveLog(log)}
              className="cursor-pointer rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition hover:border-purple-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-[#14092A]">
                    {log.recipient}
                  </h3>
                  <p className="mt-0.5 break-all text-xs text-[#64748B]">
                    {log.email}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${STATUS_STYLES[log.status]}`}
                >
                  {log.status}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[#64748B]">Company</p>
                  <p className="mt-0.5 truncate font-medium text-[#14092A]">
                    {log.company}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[#64748B]">Scheduled batch</p>
                  <p className="mt-0.5 font-medium text-[#14092A]">
                    {log.scheduledBatch}
                  </p>
                </div>
                <div className="col-span-2 min-w-0">
                  <p className="font-semibold text-[#64748B]">Subject</p>
                  <p className="mt-0.5 text-[#14092A]">{log.subject}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`View details for ${log.recipient}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveLog(log);
                }}
                className="owner-open-details-action mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
              >
                Open log details
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </article>
          ))
        )}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
                <th className="whitespace-nowrap px-4 py-3">Recipient</th>
                <th className="whitespace-nowrap px-4 py-3">Company</th>
                <th className="px-4 py-3">Subject</th>
                <th className="whitespace-nowrap px-4 py-3">Scheduled Batch</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="w-24 whitespace-nowrap px-4 py-3 text-center">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-[#64748B]"
                  >
                    No log entries match your search or filters.
                  </td>
                </tr>
              ) : (
                pageItems.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setActiveLog(log)}
                    className="cursor-pointer transition-colors hover:bg-purple-50/30"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#14092A]">{log.recipient}</p>
                      <p className="text-xs text-[#64748B]">{log.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#14092A]">
                      {log.company}
                    </td>
                    <td className="max-w-[280px] px-4 py-3 text-xs leading-relaxed text-[#475569]">
                      {log.subject}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-[#14092A]">
                      {log.scheduledBatch}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${STATUS_STYLES[log.status]}`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="w-24 px-4 py-3 text-center align-middle">
                      <button
                        type="button"
                        aria-label={`View details for ${log.recipient}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          setActiveLog(log);
                        }}
                        className="owner-open-details-action inline-flex min-w-16 items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                        View
                      </button>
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
        startItem={filtered.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, filtered.length)}
        totalItems={filtered.length}
        itemLabel="log entries"
        onPageChange={setPage}
      />

      {activeLog && (
        <OwnerActivityDetailsModal
          item={activeLog}
          onClose={() => setActiveLog(null)}
        />
      )}
    </div>
  );
}
