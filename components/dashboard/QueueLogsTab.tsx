"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, Eye, Search, X } from "lucide-react";
import { PaginationFooter } from "./PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import type { AccountActivity, QueueLogItem, QueueStatus } from "./types";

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

type ActivityEntry =
  | {
      id: string;
      kind: "email";
      title: string;
      detail: string;
      time: string;
      sortTime: number;
      log: QueueLogItem;
    }
  | {
      id: string;
      kind: "lead-discovery" | "account";
      title: string;
      detail: string;
      time: string;
      sortTime: number;
    };

function getSortTime(value?: string) {
  const timestamp = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function getEmailActivityTitle(status: QueueStatus) {
  if (status === "Approved / Queued") return "Email approved and queued";
  if (status === "Sent") return "Email sent";
  return "Email send failed";
}

export function QueueLogsTab({ logs, accountActivity }: QueueLogsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [batchFilter, setBatchFilter] = useState<string>("All Batches");
  const [showLimit, setShowLimit] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeActivity, setActiveActivity] = useState<ActivityEntry | null>(null);

  const activities = useMemo<ActivityEntry[]>(() => [
    ...logs.map((log): ActivityEntry => ({
      id: `email-${log.id}`,
      kind: "email",
      title: getEmailActivityTitle(log.status),
      detail: `${log.recipient} (${log.email}) · ${log.company} · ${log.subject}`,
      time: log.timestamp ?? "Time unavailable",
      sortTime: getSortTime(log.sortAt ?? log.timestamp),
      log,
    })),
    ...accountActivity.map((event): ActivityEntry => ({
      id: `account-${event.id}`,
      kind: event.action.toLowerCase().includes("lead discovery")
        ? "lead-discovery"
        : "account",
      title: event.action,
      detail: event.detail,
      time: event.time,
      sortTime: getSortTime(event.sortAt ?? event.time),
    })),
  ].sort((first, second) => second.sortTime - first.sortTime), [logs, accountActivity]);

  const filteredActivities = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activities.filter((item) => {
      const matchesStatus = statusFilter === "All" ||
        (item.kind === "email" && item.log.status === statusFilter);
      if (!matchesStatus) return false;

      const matchesBatch = batchFilter === "All Batches" ||
        (item.kind === "email" && item.log.scheduledBatch === batchFilter);
      if (!matchesBatch) return false;

      if (!query) return true;
      return `${item.title} ${item.detail}`.toLowerCase().includes(query);
    });
  }, [activities, searchQuery, statusFilter, batchFilter]);

  const totalItems = filteredActivities.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / showLimit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * showLimit;
  const visibleActivities = filteredActivities.slice(startIndex, startIndex + showLimit);
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(startIndex + visibleActivities.length, totalItems);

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
              One timeline for lead searches, account changes, and email activity.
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
              placeholder="Search activities, recipient, company, or subject..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-2 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:flex sm:justify-end sm:gap-3">
            {logs.length > 0 && (
              <OwnerSelect
                value={batchFilter}
                options={BATCH_OPTIONS}
                onChange={(value) => {
                  setBatchFilter(value);
                  setCurrentPage(1);
                }}
                ariaLabel={`Batch: ${batchFilter}`}
                prefix="Batch:"
                containerClassName="w-full min-w-0 sm:w-[184px]"
              />
            )}
            <OwnerSelect
              value={showLimit}
              options={SHOW_OPTIONS}
              onChange={(value) => {
                setShowLimit(value);
                setCurrentPage(1);
              }}
              ariaLabel={`Show ${showLimit} activities`}
              containerClassName="w-full min-w-0 sm:w-[132px]"
            />
          </div>
        </div>

        {/* Status Filter Pills */}
        {logs.length > 0 && (
          <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap">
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
                  className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border px-2.5 py-2 text-center text-xs font-semibold transition-colors sm:w-auto sm:px-3 ${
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
        )}
      </div>

      {/* Mobile Activity Cards */}
      <div className="space-y-3 md:hidden">
        {visibleActivities.length === 0 ? (
          <div className="rounded-2xl border border-purple-100/80 bg-white px-5 py-8 text-center shadow-sm">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 text-[#6D28D9]">
              <Search className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-sm font-semibold text-[#14092A]">
              No matching activity
            </h3>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#64748B]">
              Try changing your search or filters to find another activity.
            </p>
          </div>
        ) : (
          visibleActivities.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#14092A]">
                    {entry.title}
                  </h3>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {entry.time}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                    entry.kind === "email"
                      ? STATUS_BADGE[entry.log.status]
                      : "border-purple-200 bg-purple-50 text-[#6D28D9]"
                  }`}
                >
                  {entry.kind === "email"
                    ? entry.log.status
                    : entry.kind === "lead-discovery" ? "Lead Discovery" : "Account"}
                </span>
              </div>

              <p className="mt-3 break-words text-xs leading-relaxed text-[#475569]">
                {entry.detail}
              </p>
              <button
                type="button"
                onClick={() => setActiveActivity(entry)}
                aria-label={`View details for ${entry.title}`}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
              >
                <Eye className="h-4 w-4" />
                View details
              </button>
            </article>
          ))
        )}
      </div>

      {/* Responsive Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] table-fixed text-left text-sm">
            <colgroup>
              <col className="w-[22%]" />
              <col className="w-[38%]" />
              <col className="w-[14%]" />
              <col className="w-[16%]" />
              <col className="w-[10%]" />
            </colgroup>
            <thead className="border-b border-purple-100 bg-purple-50/70 text-xs uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-4 py-3 font-semibold">Activity</th>
                <th className="px-4 py-3 font-semibold">Details</th>
                <th className="px-4 py-3 text-center font-semibold">Type / Status</th>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 text-center font-semibold">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-100/70">
              {visibleActivities.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-[#475569]"
                  >
                    No activities match this search or filter yet.
                  </td>
                </tr>
              ) : (
                visibleActivities.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => setActiveActivity(entry)}
                    className="cursor-pointer hover:bg-[#FAF8FF]/70"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="line-clamp-2 break-words font-semibold text-[#14092A]">{entry.title}</div>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs text-[#475569]">
                      <div className="line-clamp-2">{entry.detail}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-middle text-center">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          entry.kind === "email"
                            ? STATUS_BADGE[entry.log.status]
                            : "border-purple-200 bg-purple-50 text-[#6D28D9]"
                        }`}
                      >
                        {entry.kind === "email"
                          ? entry.log.status
                          : entry.kind === "lead-discovery" ? "Lead Discovery" : "Account"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs text-[#475569]">{entry.time}</td>
                    <td className="px-4 py-3.5 align-middle text-center">
                      <button
                        type="button"
                        onClick={(event) => { event.stopPropagation(); setActiveActivity(entry); }}
                        aria-label={`View details for ${entry.title}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
                      >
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
        itemLabel="activities"
        onPageChange={(page) => setCurrentPage(page)}
      />

      {activeActivity && typeof document !== "undefined" ? createPortal((
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white sm:p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200">
                  {activeActivity.kind === "email"
                    ? "Email activity"
                    : activeActivity.kind === "lead-discovery" ? "Lead Discovery activity" : "Account activity"}
                </p>
                <h2 className="mt-1 text-2xl font-bold">{activeActivity.title}</h2>
                <p className="mt-2 text-sm text-purple-200/80">{activeActivity.time}</p>
              </div>
              <button type="button" onClick={() => setActiveActivity(null)} aria-label="Close details" className="rounded-xl p-2 text-purple-200 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <section className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Details
                </p>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#14092A]">
                  {activeActivity.detail}
                </p>
              </section>
              {activeActivity.kind === "email" && (
                <>
                  <div className="grid gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Recipient</p>
                      <p className="mt-1 font-semibold text-[#14092A]">{activeActivity.log.recipient}</p>
                      <p className="break-all text-[#475569]">{activeActivity.log.email}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Company</p>
                      <p className="mt-1 font-semibold text-[#14092A]">{activeActivity.log.company}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-3 py-1.5 font-semibold text-[#6D28D9]">
                      <Clock className="h-3.5 w-3.5" />
                      Scheduled batch: {activeActivity.log.scheduledBatch}
                    </span>
                    <span className={`rounded-full border px-3 py-1.5 font-semibold ${STATUS_BADGE[activeActivity.log.status]}`}>
                      {activeActivity.log.status}
                    </span>
                  </div>
                  {activeActivity.log.status === "Failed" && (
                    <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      <span className="font-semibold">Failure reason:</span>{" "}
                      {activeActivity.log.failureReason ?? "No failure reason recorded."}
                    </p>
                  )}
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Subject Line</p>
                    <p className="mt-1 text-base font-bold text-[#14092A]">{activeActivity.log.subject}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Email Message</p>
                    <div className="mt-2 whitespace-pre-wrap rounded-2xl border border-purple-100 bg-white p-4 text-sm leading-relaxed text-[#475569]">
                      {activeActivity.log.body ?? "No message body was recorded for this activity."}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ), document.body) : null}
    </div>
  );
}
