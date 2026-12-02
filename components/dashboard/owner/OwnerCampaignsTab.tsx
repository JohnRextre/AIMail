"use client";

import { useState } from "react";
import {
  ChevronDown,
  Eye,
  Layers,
  Search,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import {
  OWNER_CAMPAIGNS,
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
  const pct = Math.round((campaign.sent / campaign.total) * 100);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-purple-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-[#6D28D9] uppercase tracking-wide">
              Campaign Details
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#14092A] leading-snug">
              {campaign.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-100 hover:text-[#14092A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Meta info */}
          <div className="grid grid-cols-2 gap-3 text-xs">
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
            <div className="col-span-2 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <p className="font-semibold text-[#475569]">Batch Schedule</p>
              <p className="mt-0.5 text-[#14092A]">{campaign.batchSchedule}</p>
            </div>
          </div>

          {/* Progress */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#475569]">Progress</span>
              <span className="font-semibold text-[#14092A]">
                {campaign.sent} / {campaign.total} sent ({pct}%)
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-purple-100">
              <div
                className="h-2.5 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Sample Email */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#475569] uppercase tracking-wide">
              Sample Approved Message
            </p>
            <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5 text-xs">
              <p className="font-semibold text-[#14092A]">
                Subject: {campaign.sampleSubject}
              </p>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-[#475569] leading-relaxed">
                {campaign.sampleBody}
              </pre>
            </div>
          </div>
        </div>

        <div className="border-t border-purple-100 px-5 py-3.5">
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
}

export function OwnerCampaignsTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [detailCampaign, setDetailCampaign] =
    useState<OwnerCampaignItem | null>(null);

  const filtered = OWNER_CAMPAIGNS.filter((c) => {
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

  const handleFilter = (f: StatusFilter) => {
    setStatusFilter(f);
    setPage(1);
  };

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white shadow-lg shadow-purple-950/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex items-center gap-3">
          <Layers className="h-5 w-5 text-purple-300" />
          <div>
            <p className="text-sm font-bold">Active Campaigns</p>
            <p className="text-xs text-purple-300">
              Monitor all outreach campaigns across your team.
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
            placeholder="Search campaigns, goals, or team members…"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        {/* Show selector */}
        <div className="relative shrink-0">
          <select
            value={showCount}
            onChange={(e) => {
              setShowCount(Number(e.target.value));
              setPage(1);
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
            onClick={() => handleFilter(s)}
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

      {/* Campaign Table */}
      <div className="overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm">
        <table className="w-full min-w-[700px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="px-4 py-3">Campaign Name</th>
              <th className="px-4 py-3">Goal</th>
              <th className="px-4 py-3">Created & Checked By</th>
              <th className="px-4 py-3">Batch Schedule</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Details</th>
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
                const pct = Math.round((c.sent / c.total) * 100);
                return (
                  <tr key={c.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#14092A] leading-snug">
                        {c.name}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{c.goal}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      <span>{c.createdBy}</span>
                      <br />
                      <span className="text-[11px]">
                        Checked: {c.checkedBy}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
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
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_COLOR[c.status]}`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setDetailCampaign(c)}
                        className="flex items-center gap-1 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
                      >
                        <Eye className="h-3 w-3" />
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
