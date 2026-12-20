"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { OwnerSelect } from "./OwnerSelect";
import {
  type OwnerCampaignItem,
  type OwnerCampaignStatus,
} from "../types";

type StatusFilter = "All" | OwnerCampaignStatus;

const STATUS_PILLS: StatusFilter[] = [
  "All",
  "Running",
  "Waiting for Check",
  "Completed",
  "Paused",
];

const STATUS_COLOR: Record<OwnerCampaignStatus, string> = {
  Running: "bg-emerald-100 text-emerald-700",
  "Waiting for Check": "bg-amber-100 text-amber-700",
  Completed: "bg-purple-100 text-[#6D28D9]",
  Paused: "bg-slate-100 text-slate-500",
};

function CampaignDetailModal({
  campaign,
  onClose,
}: {
  campaign: OwnerCampaignItem;
  onClose: () => void;
}) {
  const pct = campaign.total > 0
    ? Math.round((campaign.sent / campaign.total) * 100)
    : 0;
  const modal = (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close campaign details"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="campaign-details-title"
        className="owner-portal-dialog relative z-10 flex h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-2xl sm:h-[90vh] sm:max-h-[840px]"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 bg-[#14092A] px-5 py-5 text-white sm:px-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-300">
              Campaign Details
            </p>
            <p id="campaign-details-title" className="mt-1 text-lg font-bold leading-snug sm:text-xl">
              {campaign.name}
            </p>
            <span
              className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_COLOR[campaign.status]}`}
            >
              {campaign.status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-lg p-2 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
          {/* Progress */}
          <div className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4">
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-[#475569]">Campaign progress</span>
              <span className="font-bold text-[#14092A]">
                {campaign.sent} / {campaign.total} sent ({pct}%)
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-purple-100">
              <div
                className="h-2.5 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Meta info */}
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">Goal</p>
              <p className="mt-0.5 text-[#14092A]">{campaign.goal}</p>
            </div>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">AI Tone</p>
              <p className="mt-0.5 text-[#14092A]">{campaign.aiTone}</p>
            </div>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">Created By</p>
              <p className="mt-0.5 text-[#14092A]">{campaign.createdBy}</p>
            </div>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">Checked By</p>
              <p className="mt-0.5 text-[#14092A]">{campaign.checkedBy}</p>
            </div>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">Batch Schedule</p>
              <p className="mt-0.5 text-[#14092A]">{campaign.batchSchedule}</p>
            </div>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">Sending Account</p>
              <p className="mt-0.5 break-all text-[#14092A]">hello@fsudolab.com</p>
            </div>
          </div>

          {/* Outreach summary */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Outreach Summary
            </p>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5 text-sm leading-relaxed text-[#475569]">
              The team is using this campaign to share a clear, helpful offer with matching contacts. Every draft is checked and approved before it is sent from the company email.
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-purple-100 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-sm font-semibold text-white shadow transition-opacity hover:opacity-90"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document === "undefined" ? null : createPortal(modal, document.body);
}

export function OwnerCampaignsTab({ campaigns }: { campaigns: OwnerCampaignItem[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [detailCampaign, setDetailCampaign] =
    useState<OwnerCampaignItem | null>(null);

  const filtered = campaigns.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.goal.toLowerCase().includes(search.toLowerCase()) ||
      c.createdBy.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === "All" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);
  const countForStatus = (status: StatusFilter) =>
    status === "All"
      ? campaigns.length
      : campaigns.filter((campaign) => campaign.status === status).length;

  const handleFilter = (f: StatusFilter) => {
    setStatusFilter(f);
    setPage(1);
  };

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-5 text-white shadow-lg shadow-purple-950/10 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">Owner workspace</p>
              <h2 className="mt-1 text-lg font-bold sm:text-xl">Active Campaigns</h2>
              <p className="mt-1 text-xs leading-relaxed text-purple-200 sm:text-sm">
                Review your team&apos;s outreach and campaign progress.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pl-14 sm:pl-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              <Activity className="h-3.5 w-3.5 text-purple-200" />
              {campaigns.length} campaigns
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {countForStatus("Running")} running
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200">
              <Clock className="h-3.5 w-3.5" />
              {countForStatus("Waiting for Check")} to review
            </span>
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
            placeholder="Search campaigns, goals, or team members…"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        <OwnerSelect
          value={showCount}
          ariaLabel={`Show ${showCount} campaigns`}
          containerClassName="w-[132px]"
          options={[5, 10, 20].map((count) => ({
            value: count,
            label: `Show ${count}`,
          }))}
          onChange={(count) => {
            setShowCount(count);
            setPage(1);
          }}
        />
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_PILLS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={statusFilter === s}
            onClick={() => handleFilter(s)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              statusFilter === s
                ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
            }`}
          >
            {s}
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                statusFilter === s
                  ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                  : "bg-purple-50 text-[#6D28D9]"
              }`}
            >
              {countForStatus(s)}
            </span>
          </button>
        ))}
      </div>

      {/* Campaign Table */}
      <div className="space-y-3 md:hidden">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#94A3B8] shadow-sm">
            No campaigns match your search or filter.
          </div>
        ) : (
          pageItems.map((c) => {
            const pct = c.total > 0 ? Math.round((c.sent / c.total) * 100) : 0;
            return (
              <article
                key={c.id}
                onClick={() => setDetailCampaign(c)}
                className="cursor-pointer overflow-hidden rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition hover:border-purple-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#6D28D9]"><Layers className="h-4 w-4" /></span>
                    <h3 className="min-w-0 pt-0.5 text-sm font-bold leading-snug text-[#14092A]">{c.name}</h3>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${STATUS_COLOR[c.status]}`}>
                    {c.status}
                  </span>
                </div>
                <p className="ml-12 mt-1 text-xs leading-relaxed text-[#64748B]">{c.goal}</p>
                <div className="mt-4 rounded-xl bg-[#FAF8FF] p-3">
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-[#475569]">Campaign progress</span><span className="shrink-0 font-bold text-[#14092A]">{c.sent} / {c.total} ({pct}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-purple-100"><div className="h-2 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" style={{ width: `${pct}%` }} /></div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div className="min-w-0"><dt className="font-semibold text-[#64748B]">Created by</dt><dd className="mt-0.5 truncate font-medium text-[#14092A]">{c.createdBy}</dd><dd className="mt-0.5 truncate text-[#64748B]">Checked by {c.checkedBy}</dd></div>
                  <div className="min-w-0"><dt className="font-semibold text-[#64748B]">Batch schedule</dt><dd className="mt-0.5 font-medium text-[#14092A]">{c.batchSchedule}</dd></div>
                </dl>
                <button
                  type="button"
                  aria-label={`View ${c.name} details`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setDetailCampaign(c);
                  }}
                  className="owner-open-details-action mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                >
                  Open campaign details
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </article>
            );
          })
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="whitespace-nowrap px-4 py-3">Campaign Name</th>
              <th className="whitespace-nowrap px-4 py-3">Goal</th>
              <th className="whitespace-nowrap px-4 py-3">Created & Checked By</th>
              <th className="whitespace-nowrap px-4 py-3">Batch Schedule</th>
              <th className="whitespace-nowrap px-4 py-3">Progress</th>
              <th className="whitespace-nowrap px-4 py-3">Status</th>
              <th className="whitespace-nowrap px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-50">
            {pageItems.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                >
                  No campaigns match your search or filter.
                </td>
              </tr>
            ) : (
              pageItems.map((c) => {
                const pct = c.total > 0 ? Math.round((c.sent / c.total) * 100) : 0;
                return (
                  <tr
                    key={c.id}
                    onClick={() => setDetailCampaign(c)}
                    className="cursor-pointer transition-colors hover:bg-purple-50/30"
                  >
                    <td className="max-w-[220px] px-4 py-3">
                      <p className="font-semibold leading-snug text-[#14092A]">
                        {c.name}
                      </p>
                    </td>
                    <td className="max-w-[200px] px-4 py-3 text-[#475569]">{c.goal}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      <span className="whitespace-nowrap">{c.createdBy}</span>
                      <br />
                      <span className="whitespace-nowrap text-[11px]">
                        Checked: {c.checkedBy}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#475569]">
                      {c.batchSchedule}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 overflow-hidden rounded-full bg-purple-100 h-1.5">
                          <div
                            className="h-1.5 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-[#475569]">
                          {c.sent}/{c.total}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${STATUS_COLOR[c.status]}`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        aria-label={`View ${c.name} details`}
                        onClick={(event) => {
                          event.stopPropagation();
                          setDetailCampaign(c);
                        }}
                        className="owner-open-details-action flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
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
        itemLabel="campaigns"
        onPageChange={setPage}
      />

      {detailCampaign && (
        <CampaignDetailModal
          campaign={detailCampaign}
          onClose={() => setDetailCampaign(null)}
        />
      )}
    </div>
  );
}
