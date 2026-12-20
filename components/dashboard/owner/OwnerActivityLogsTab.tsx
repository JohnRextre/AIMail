"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, ArrowUpRight, ListChecks, Search, X } from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "./OwnerSelect";
import { OwnerActivityDetailsModal } from "./OwnerActivityDetailsModal";
import type { OwnerAccountActivity, QueueLogItem, QueueStatus } from "../types";

type StatusFilter = "All" | QueueStatus;
type ActivityFilter = "All activity" | "Work activity" | "Email activity" | "Owner actions" | "Employee actions";
type SortOrder = "Newest first" | "Oldest first";
type BatchFilter =
  | "All Batches"
  | "9:00 AM Batch"
  | "1:00 PM Batch"
  | "4:00 PM Batch"
  | "Manual Send";

interface ActivityEntry {
  id: string;
  source: "work" | "email";
  actorId: string;
  actorName: string;
  actorRole: "Owner" | "Employee" | "System";
  action: string;
  detail: string;
  time: string;
  sortTime: number;
  status?: QueueStatus;
  batch?: string;
  log?: QueueLogItem;
}

function getActivityDetailFields(detail: string) {
  const sections = detail.split(" · ").map((section) => section.trim()).filter(Boolean);
  if (sections.length === 0) return [{ label: "Activity details", value: "No details recorded." }];

  return sections.map((section) => {
    const separatorIndex = section.indexOf(":");
    if (separatorIndex > 0) {
      return {
        label: section.slice(0, separatorIndex).trim(),
        value: section.slice(separatorIndex + 1).trim(),
      };
    }

    const resultMatch = section.match(/^(\d+)\s+(results?)$/i);
    if (resultMatch) return { label: "Results", value: resultMatch[1] };

    return {
      label: sections.length === 1 ? "Activity details" : "Additional detail",
      value: section,
    };
  });
}

function OwnerWorkActivityDetailsModal({
  entry,
  onClose,
}: {
  entry: ActivityEntry;
  onClose: () => void;
}) {
  const detailFields = getActivityDetailFields(entry.detail);
  const modal = (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close activity details"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-work-activity-details-title"
        className="owner-portal-dialog relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-5 text-white sm:px-7">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
              <Activity className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-200">
                Full activity record
              </p>
              <h2
                id="owner-work-activity-details-title"
                className="mt-1 break-words text-xl font-bold sm:text-2xl"
              >
                {entry.action}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-xl p-2 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
          <dl className="grid gap-3 rounded-2xl border border-purple-100 bg-purple-50/70 p-4 sm:grid-cols-3">
            {[
              { label: "Name", value: entry.actorName },
              { label: "Role", value: entry.actorRole },
              { label: "Time", value: entry.time },
            ].map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                  {item.label}
                </dt>
                <dd className="mt-1 break-words text-sm font-semibold text-[#14092A]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <section aria-label="Full activity details">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Full details
            </h3>
            <dl className="mt-2 grid gap-3 sm:grid-cols-2">
              {detailFields.map((field, index) => (
                <div
                  key={`${field.label}-${index}`}
                  className={`min-w-0 rounded-2xl border border-purple-100 bg-white p-4 ${
                    detailFields.length === 1 ? "sm:col-span-2" : ""
                  }`}
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[#4C1D95]">
                    {field.label}
                  </dt>
                  <dd className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#475569]">
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-purple-100 px-5 py-3 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#A855F7] px-5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );

  return typeof document === "undefined" ? null : createPortal(modal, document.body);
}

interface OwnerActivityLogsTabProps {
  logs: QueueLogItem[];
  workActivity: OwnerAccountActivity[];
  workActivityLoading: boolean;
  workActivityError: string | null;
}

const STATUS_FILTERS: StatusFilter[] = [
  "All",
  "Approved / Queued",
  "Sent",
  "Failed",
];

const ACTIVITY_OPTIONS: OwnerSelectOption<ActivityFilter>[] = [
  { value: "All activity", label: "All activity" },
  { value: "Work activity", label: "Work activity" },
  { value: "Email activity", label: "Email activity" },
  { value: "Owner actions", label: "Owner actions" },
  { value: "Employee actions", label: "Employee actions" },
];

const SORT_OPTIONS: OwnerSelectOption<SortOrder>[] = [
  { value: "Newest first", label: "Newest first" },
  { value: "Oldest first", label: "Oldest first" },
];

const BATCH_OPTIONS: OwnerSelectOption<BatchFilter>[] = [
  { value: "All Batches", label: "All batches" },
  { value: "9:00 AM Batch", label: "9:00 AM batch" },
  { value: "1:00 PM Batch", label: "1:00 PM batch" },
  { value: "4:00 PM Batch", label: "4:00 PM batch" },
  { value: "Manual Send", label: "Manual send" },
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `${count}`,
}));

function getSortTime(value?: string) {
  const timestamp = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function getEmailActivityTitle(status: QueueStatus) {
  if (status === "Approved / Queued") return "Email approved and queued";
  if (status === "Sent") return "Email sent";
  return "Email send failed";
}

export function OwnerActivityLogsTab({
  logs,
  workActivity,
  workActivityLoading,
  workActivityError,
}: OwnerActivityLogsTabProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [batchFilter, setBatchFilter] = useState<BatchFilter>("All Batches");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("All activity");
  const [personFilter, setPersonFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("Newest first");
  const [showCount, setShowCount] = useState(10);
  const [page, setPage] = useState(1);
  const [activeEntry, setActiveEntry] = useState<ActivityEntry | null>(null);

  const allEntries = useMemo<ActivityEntry[]>(() => {
    const actorsById = new Map(workActivity.map((item) => [item.actorId, item]));
    const employeeEntries = workActivity.map((item): ActivityEntry => ({
      id: `work-${item.id}`,
      source: "work",
      actorId: item.actorId,
      actorName: item.actorName,
      actorRole: item.actorRole,
      action: item.action,
      detail: item.detail,
      time: item.time,
      sortTime: getSortTime(item.sortAt ?? item.time),
    }));
    const emailEntries = logs.map((log): ActivityEntry => {
      const actor = log.checkedBy ? actorsById.get(log.checkedBy) : undefined;
      return {
        id: `email-${log.id}`,
        source: "email",
        actorId: actor?.actorId ?? (log.checkedByName ? log.checkedBy ?? "email-system" : "email-system"),
        actorName: actor?.actorName ?? log.checkedByName ?? "Email system",
        actorRole: actor?.actorRole ?? log.checkedByRole ?? "System",
        action: getEmailActivityTitle(log.status),
        detail: `${log.recipient} (${log.email}) · ${log.company} · ${log.subject} · ${log.scheduledBatch}`,
        time: log.timestamp ?? "Time unavailable",
        sortTime: getSortTime(log.sortAt ?? log.timestamp),
        status: log.status,
        batch: log.scheduledBatch,
        log,
      };
    });
    return [...employeeEntries, ...emailEntries];
  }, [logs, workActivity]);

  const personOptions = useMemo<OwnerSelectOption<string>[]>(() => {
    const people = new Map<string, string>();
    for (const entry of allEntries) {
      people.set(entry.actorId, `${entry.actorName} (${entry.actorRole})`);
    }
    return [
      { value: "all", label: "All people" },
      ...Array.from(people, ([value, label]) => ({ value, label }))
        .sort((first, second) => first.label.localeCompare(second.label)),
    ];
  }, [allEntries]);

  const query = search.trim().toLowerCase();
  const filteredActivities = allEntries
    .filter((entry) => {
      const matchesSearch =
        !query ||
        `${entry.actorName} ${entry.actorRole} ${entry.action} ${entry.detail}`.toLowerCase().includes(query);
      const matchesType =
        activityFilter === "All activity" ||
        (activityFilter === "Work activity" && entry.source === "work") ||
        (activityFilter === "Email activity" && entry.source === "email") ||
        (activityFilter === "Owner actions" && entry.source === "work" && entry.actorRole === "Owner") ||
        (activityFilter === "Employee actions" && entry.source === "work" && entry.actorRole === "Employee");
      const matchesPerson = personFilter === "all" || entry.actorId === personFilter;
      const matchesStatus =
        statusFilter === "All" ||
        (entry.source === "email" && entry.status === statusFilter);
      const matchesBatch =
        batchFilter === "All Batches" ||
        (entry.source === "email" && entry.batch === batchFilter);
      return matchesSearch && matchesType && matchesPerson && matchesStatus && matchesBatch;
    })
    .sort((first, second) =>
      sortOrder === "Newest first"
        ? second.sortTime - first.sortTime
        : first.sortTime - second.sortTime
    );

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filteredActivities.slice(start, start + showCount);
  const showEmailFilters = activityFilter === "Email activity";

  const countForStatus = (status: StatusFilter) =>
    status === "All"
      ? allEntries.filter((entry) => entry.source === "email").length
      : allEntries.filter((entry) => entry.source === "email" && entry.status === status).length;

  const resetPage = () => setPage(1);
  const updateActivityFilter = (value: ActivityFilter) => {
    setActivityFilter(value);
    setStatusFilter("All");
    setBatchFilter("All Batches");
    resetPage();
  };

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
              <h2 className="mt-1 text-lg font-bold sm:text-xl">Activity Logs</h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                One timeline for owner and employee work, plus email activity. Sign-in and sign-out events are excluded.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:ml-auto">
            <Activity className="h-3.5 w-3.5 text-purple-200" />
            {allEntries.length} log entries
          </span>
        </div>
      </header>

      <section
        aria-label="Filter activity logs"
        className="space-y-3 rounded-2xl border border-purple-100 bg-purple-50/50 p-3 shadow-sm sm:p-4"
      >
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-[minmax(260px,1fr)_170px_170px_160px_130px]">
          <div className="relative min-w-0 min-[360px]:col-span-2 xl:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search names, actions, or details..."
              aria-label="Search activity logs"
              className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <OwnerSelect
            value={personFilter}
            options={personOptions}
            onChange={(value) => {
              setPersonFilter(value);
              resetPage();
            }}
            ariaLabel="Filter by name"
            prefix="Name:"
            containerClassName="w-full min-w-0 xl:w-[170px]"
          />
          <OwnerSelect
            value={activityFilter}
            options={ACTIVITY_OPTIONS}
            onChange={updateActivityFilter}
            ariaLabel="Filter by activity type"
            prefix="Type:"
            containerClassName="w-full min-w-0 xl:w-[170px]"
          />
          <OwnerSelect
            value={sortOrder}
            options={SORT_OPTIONS}
            onChange={(value) => {
              setSortOrder(value);
              resetPage();
            }}
            ariaLabel="Sort activity logs"
            containerClassName="w-full xl:w-[160px]"
          />
          <OwnerSelect
            value={showCount}
            options={SHOW_OPTIONS}
            onChange={(value) => {
              setShowCount(value);
              resetPage();
            }}
            ariaLabel="Choose activity entries per page"
            prefix="Show:"
            containerClassName="w-full xl:w-[130px]"
          />
        </div>

        {showEmailFilters && (
          <div className="flex flex-col gap-3 border-t border-purple-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Filter email activity by status" className="flex flex-wrap gap-2">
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
            <OwnerSelect
              value={batchFilter}
              options={BATCH_OPTIONS}
              onChange={(value) => {
                setBatchFilter(value);
                resetPage();
              }}
              ariaLabel={`Batch: ${batchFilter}`}
              prefix="Batch:"
              containerClassName="w-full sm:w-[184px]"
            />
          </div>
        )}
      </section>

      <div className="space-y-3 md:hidden">
        {pageItems.map((entry) => (
          <article key={entry.id} className="rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#14092A]">{entry.actorName}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  {entry.source === "email" ? "Email activity" : `${entry.actorRole} action`}
                </p>
              </div>
              <time className="text-[11px] text-[#64748B]">{entry.time}</time>
            </div>
            <p className="mt-3 text-sm font-semibold text-[#6D28D9]">{entry.action}</p>
            <div className="mt-1 flex items-end gap-4">
              <p className="line-clamp-2 min-h-10 min-w-0 flex-1 break-words text-xs leading-5 text-[#475569]">
                {entry.detail}
              </p>
              <button
                type="button"
                onClick={() => setActiveEntry(entry)}
                className="owner-open-details-action inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-2.5 text-[11px] font-semibold text-[#6D28D9] transition hover:bg-purple-100"
              >
                View details
                {entry.log && <ArrowUpRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="bg-purple-50/70 text-xs font-semibold text-[#475569]">
                <th scope="col" className="whitespace-nowrap px-4 py-3">Time</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3">Name</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3">Type</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3">Activity</th>
                <th scope="col" className="w-[30%] px-4 py-3">Details</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 text-center">View Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {pageItems.map((entry) => (
                <tr key={entry.id} className="transition-colors hover:bg-purple-50/30">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B]">
                    <time>{entry.time}</time>
                  </td>
                  <th scope="row" className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#14092A]">
                    {entry.actorName}
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B]">
                    {entry.source === "email" ? "Email" : entry.actorRole}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#6D28D9]">
                    <span>{entry.action}</span>
                  </td>
                  <td className="max-w-[420px] px-4 py-3 text-xs text-[#475569]">
                    <p className="line-clamp-2 min-h-10 break-words leading-5">
                      {entry.detail}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setActiveEntry(entry)}
                      className="owner-open-details-action inline-flex min-h-9 items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-[10px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                    >
                      View details
                      {entry.log && <ArrowUpRight className="h-3 w-3" />}
                    </button>
                  </td>
                </tr>
              ))}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={6} role={workActivityLoading ? "status" : undefined} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    {workActivityLoading && allEntries.length === 0
                      ? "Loading activity..."
                      : allEntries.length === 0 && workActivityError
                        ? "Work activity could not be loaded."
                        : "No activity matches your search or filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden">
        {pageItems.length === 0 && (
          <p role={workActivityLoading && allEntries.length === 0 ? "status" : undefined} className="rounded-2xl border border-purple-100 bg-white px-5 py-8 text-center text-sm text-[#64748B]">
            {workActivityLoading && allEntries.length === 0
              ? "Loading activity..."
              : allEntries.length === 0 && workActivityError
                ? "Work activity could not be loaded."
                : "No activity matches your search or filters."}
          </p>
        )}
      </div>

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={filteredActivities.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, filteredActivities.length)}
        totalItems={filteredActivities.length}
        itemLabel="activity entries"
        onPageChange={setPage}
      />

      {activeEntry?.log && (
        <OwnerActivityDetailsModal
          item={activeEntry.log}
          onClose={() => setActiveEntry(null)}
        />
      )}
      {activeEntry && !activeEntry.log && (
        <OwnerWorkActivityDetailsModal
          entry={activeEntry}
          onClose={() => setActiveEntry(null)}
        />
      )}
    </div>
  );
}
