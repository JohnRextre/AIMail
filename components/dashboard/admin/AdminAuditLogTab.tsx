"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  ArrowUpRight,
  Clock,
  Eye,
  Info,
  ListChecks,
  Search,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import {
  OwnerSelect,
  type OwnerSelectOption,
} from "../owner/OwnerSelect";

type AuditArea =
  | "Users & permissions"
  | "Sending rules"
  | "API connections"
  | "Suppression list"
  | "Admin settings";
type ActivityType =
  | "Team & access"
  | "Configuration"
  | "Protection"
  | "Notifications";
type ActivityFilter = "All" | ActivityType;
type AreaFilter = "All areas" | AuditArea;

interface SampleAuditEvent {
  id: string;
  time: string;
  actor: string;
  action: string;
  area: AuditArea;
  activityType: ActivityType;
  target: string;
  details: string;
  previousValue: string;
  newValue: string;
}

const AREA_OPTIONS: OwnerSelectOption<AreaFilter>[] = [
  { value: "All areas", label: "All areas" },
  { value: "Users & permissions", label: "Users & permissions" },
  { value: "Sending rules", label: "Sending rules" },
  { value: "API connections", label: "API connections" },
  { value: "Suppression list", label: "Suppression list" },
  { value: "Admin settings", label: "Admin settings" },
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

const ACTIVITY_FILTERS: ActivityFilter[] = [
  "All",
  "Team & access",
  "Configuration",
  "Protection",
  "Notifications",
];

const SAMPLE_AUDIT_EVENTS: SampleAuditEvent[] = [
  {
    id: "sample-1",
    time: "Dec 9, 2026 • 3:42 PM",
    actor: "Demo Admin",
    action: "Updated sending rules",
    area: "Sending rules",
    activityType: "Configuration",
    target: "Workspace daily limit",
    details: "Changed the maximum number of emails allowed per day.",
    previousValue: "40 emails per day",
    newValue: "50 emails per day",
  },
  {
    id: "sample-2",
    time: "Dec 9, 2026 • 2:10 PM",
    actor: "Demo Admin",
    action: "Changed team role",
    area: "Users & permissions",
    activityType: "Team & access",
    target: "alex@example.test",
    details: "Updated the role assigned to this sample team account.",
    previousValue: "Invite Sent",
    newValue: "Employee",
  },
  {
    id: "sample-3",
    time: "Dec 8, 2026 • 4:35 PM",
    actor: "Demo Admin",
    action: "Updated API connection",
    area: "API connections",
    activityType: "Configuration",
    target: "AI Writer connection",
    details: "Updated the sample provider connection configuration.",
    previousValue: "Disconnected",
    newValue: "Connected",
  },
  {
    id: "sample-4",
    time: "Dec 8, 2026 • 11:18 AM",
    actor: "Demo Admin",
    action: "Added suppression entry",
    area: "Suppression list",
    activityType: "Protection",
    target: "sample.contact@example.test",
    details: "Added this sample address to the blocked contact list.",
    previousValue: "Not blocked",
    newValue: "Auto-Blocked",
  },
  {
    id: "sample-5",
    time: "Dec 7, 2026 • 9:05 AM",
    actor: "Demo Admin",
    action: "Changed notification preferences",
    area: "Admin settings",
    activityType: "Notifications",
    target: "Provider status alerts",
    details: "Changed the provider status notification preference.",
    previousValue: "Off",
    newValue: "On",
  },
];

function AuditEventDetailsModal({
  event,
  onClose,
}: {
  event: SampleAuditEvent;
  onClose: () => void;
}) {
  const modal = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close audit details"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-event-title"
        className="owner-portal-dialog relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-5 text-white sm:px-7">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-200">
              Sample audit event · {event.area}
            </p>
            <h2
              id="audit-event-title"
              className="mt-1 break-words text-xl font-bold sm:text-2xl"
            >
              {event.action}
            </h2>
            <p className="mt-1 break-words text-sm text-purple-200/80">
              {event.target}
            </p>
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

        <div className="min-h-0 space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                Admin
              </p>
              <p className="mt-1 text-sm font-semibold text-[#14092A]">
                {event.actor}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                Date and time
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#14092A]">
                <Clock className="h-3.5 w-3.5 text-[#6D28D9]" />
                {event.time}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                Target
              </p>
              <p className="mt-1 break-words text-sm font-semibold text-[#14092A]">
                {event.target}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Full details
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {event.details}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-purple-100 bg-white p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                Previous value
              </p>
              <p className="mt-1 break-words text-sm font-medium text-[#475569]">
                {event.previousValue}
              </p>
            </div>
            <div className="rounded-xl border border-purple-100 bg-white p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                New value
              </p>
              <p className="mt-1 break-words text-sm font-semibold text-[#4C1D95]">
                {event.newValue}
              </p>
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-[#FAF8FF] p-3 text-xs leading-relaxed text-[#4C1D95]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4C1D95]" />
            This is sample data for preview only, not a real audit record.
          </p>
        </div>
      </section>
    </div>
  );

  return typeof document === "undefined"
    ? null
    : createPortal(modal, document.body);
}

export function AdminAuditLogTab() {
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState<AreaFilter>("All areas");
  const [activityFilter, setActivityFilter] =
    useState<ActivityFilter>("All");
  const [showCount, setShowCount] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] =
    useState<SampleAuditEvent | null>(null);

  const query = search.trim().toLowerCase();
  const filteredEvents = SAMPLE_AUDIT_EVENTS.filter((event) => {
    const matchesSearch =
      !query ||
      event.actor.toLowerCase().includes(query) ||
      event.action.toLowerCase().includes(query) ||
      event.area.toLowerCase().includes(query) ||
      event.target.toLowerCase().includes(query) ||
      event.details.toLowerCase().includes(query);
    const matchesArea =
      areaFilter === "All areas" || event.area === areaFilter;
    const matchesActivity =
      activityFilter === "All" || event.activityType === activityFilter;
    return matchesSearch && matchesArea && matchesActivity;
  });
  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filteredEvents.slice(start, start + showCount);
  const countForActivity = (activity: ActivityFilter) =>
    activity === "All"
      ? SAMPLE_AUDIT_EVENTS.length
      : SAMPLE_AUDIT_EVENTS.filter(
          (event) => event.activityType === activity
        ).length;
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
                Admin workspace
              </p>
              <h2 className="mt-1 text-lg font-bold sm:text-xl">Audit Log</h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                Sample entries only; database logging is not connected yet.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:ml-auto">
            <Activity className="h-3.5 w-3.5 text-purple-200" />
            {SAMPLE_AUDIT_EVENTS.length} sample log entries
          </span>
        </div>
      </header>

      <section aria-label="Filter audit events" className="space-y-3">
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
              placeholder="Search admin, action, target, or details…"
              className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_132px] items-center gap-3 sm:flex sm:justify-end">
            <OwnerSelect
              value={areaFilter}
              options={AREA_OPTIONS}
              onChange={(value) => {
                setAreaFilter(value);
                resetPage();
              }}
              ariaLabel={`Area: ${areaFilter}`}
              prefix="Area:"
              containerClassName="min-w-0 w-full sm:w-[200px]"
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
          {ACTIVITY_FILTERS.map((activity) => {
            const isActive = activityFilter === activity;
            return (
              <button
                key={activity}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setActivityFilter(activity);
                  resetPage();
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {activity}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                    isActive
                      ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                      : "bg-purple-50 text-[#6D28D9]"
                  }`}
                >
                  {countForActivity(activity)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#94A3B8] shadow-sm">
            No audit events match your search or filters.
          </div>
        ) : pageItems.map((event) => (
            <article
              key={event.id}
              className="rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-[#14092A]">
                    {event.action}
                  </h3>
                  <p className="mt-0.5 break-words text-xs text-[#64748B]">
                    {event.target}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-[10px] font-semibold text-[#6D28D9]">
                  {event.activityType}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div>
                  <p className="font-semibold text-[#64748B]">Admin</p>
                  <p className="mt-0.5 font-medium text-[#14092A]">
                    {event.actor}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#64748B]">Area</p>
                  <p className="mt-0.5 font-medium text-[#14092A]">
                    {event.area}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="font-semibold text-[#64748B]">Date and time</p>
                  <p className="mt-0.5 font-medium text-[#14092A]">
                    {event.time}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`View details for ${event.action}`}
                onClick={() => setSelectedEvent(event)}
                className="owner-open-details-action mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
              >
                Open audit details
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </article>
          ))}
        </div>

        <div className="hidden overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
                  <th className="whitespace-nowrap px-4 py-3">Admin</th>
                  <th className="whitespace-nowrap px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="whitespace-nowrap px-4 py-3">Area</th>
                  <th className="whitespace-nowrap px-4 py-3">Date and time</th>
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
                      No audit events match your search or filters.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((event) => (
                    <tr
                      key={event.id}
                      className="transition-colors hover:bg-purple-50/30"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#14092A]">
                        {event.actor}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[#14092A]">
                        {event.action}
                      </td>
                      <td className="max-w-[240px] px-4 py-3 text-xs leading-relaxed text-[#475569]">
                        {event.target}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-[#14092A]">
                        {event.area}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B]">
                        {event.time}
                      </td>
                      <td className="w-24 px-4 py-3 text-center align-middle">
                        <button
                          type="button"
                          aria-label={`View details for ${event.action}`}
                          onClick={() => setSelectedEvent(event)}
                          className="owner-open-details-action inline-flex min-w-16 items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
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
        startItem={filteredEvents.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, filteredEvents.length)}
        totalItems={filteredEvents.length}
        itemLabel="audit events"
        onPageChange={setPage}
      />

      {selectedEvent && (
        <AuditEventDetailsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}
