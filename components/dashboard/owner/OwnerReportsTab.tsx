"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Download,
  Send,
} from "lucide-react";
import type { OwnerCampaignItem, QueueLogItem } from "../types";

type DateRange = "7d" | "30d" | "90d" | "all";

const DATE_RANGES: { id: DateRange; label: string }[] = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "all", label: "All loaded" },
];

interface OwnerReportsTabProps {
  campaigns: OwnerCampaignItem[];
  queueLogs: QueueLogItem[];
  isLoading: boolean;
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Send;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[#64748B]">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#6D28D9]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-[#14092A]">{value}</p>
      <p className="mt-1 text-[11px] text-[#64748B]">{detail}</p>
    </div>
  );
}

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export function OwnerReportsTab({
  campaigns,
  queueLogs,
  isLoading,
}: OwnerReportsTabProps) {
  const [dateRange, setDateRange] = useState<DateRange>("30d");
  const [exportMessage, setExportMessage] = useState("");
  const [reportNow, setReportNow] = useState<number | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setReportNow(Date.now()), 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const report = useMemo(() => {
    const days = dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : dateRange === "90d" ? 90 : null;
    const cutoff = days === null || reportNow === null
      ? null
      : reportNow - days * 24 * 60 * 60 * 1000;
    const activity = queueLogs.filter((item) => {
      if (dateRange === "all") return true;
      if (cutoff === null) return false;
      if (!item.sortAt) return false;
      const timestamp = new Date(item.sortAt).getTime();
      return Number.isFinite(timestamp) && timestamp >= cutoff && timestamp <= (reportNow ?? 0);
    });

    const sent = activity.filter((item) => item.status === "Sent").length;
    const failed = activity.filter((item) => item.status === "Failed").length;
    const queued = activity.filter((item) => item.status === "Approved / Queued").length;
    const completed = sent + failed;
    const successRate = completed > 0 ? Math.round((sent / completed) * 100) : null;
    const batchMap = new Map<string, { sent: number; failed: number; queued: number }>();

    for (const item of activity) {
      const batch = item.scheduledBatch.trim() || "Unscheduled";
      const summary = batchMap.get(batch) ?? { sent: 0, failed: 0, queued: 0 };
      if (item.status === "Sent") summary.sent += 1;
      if (item.status === "Failed") summary.failed += 1;
      if (item.status === "Approved / Queued") summary.queued += 1;
      batchMap.set(batch, summary);
    }

    return {
      activity,
      sent,
      failed,
      queued,
      successRate,
      batches: Array.from(batchMap, ([name, summary]) => ({ name, ...summary }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      campaigns: [...campaigns].sort((a, b) => b.sent - a.sent || a.name.localeCompare(b.name)),
    };
  }, [campaigns, dateRange, queueLogs, reportNow]);

  const exportReport = () => {
    const rangeLabel = DATE_RANGES.find((range) => range.id === dateRange)?.label ?? dateRange;
    const rows: (string | number)[][] = [
      ["Owner workspace report", rangeLabel],
      ["Emails sent", report.sent],
      ["Failed sends", report.failed],
      ["Emails in queue", report.queued],
      ["Send success rate", report.successRate === null ? "N/A" : `${report.successRate}%`],
      [],
      ["Sending window", "Sent", "Failed", "In queue"],
      ...report.batches.map((batch) => [batch.name, batch.sent, batch.failed, batch.queued]),
      [],
      ["Campaign", "Created by", "Status", "Sent", "Total contacts", "Progress"],
      ...report.campaigns.map((campaign) => [
        campaign.name,
        campaign.createdBy,
        campaign.status,
        campaign.sent,
        campaign.total,
        campaign.total > 0 ? `${Math.round((campaign.sent / campaign.total) * 100)}%` : "N/A",
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `owner-report-${dateRange}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportMessage("Report downloaded as CSV.");
  };
  const isReportLoading = isLoading || (dateRange !== "all" && reportNow === null);

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6D28D9]">
            Owner workspace
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#14092A] sm:text-2xl">
            Reports
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Review sending outcomes and current campaign progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Report date range"
            className="flex items-center gap-1 rounded-xl bg-purple-50/70 p-1"
          >
            {DATE_RANGES.map((range) => (
              <button
                key={range.id}
                type="button"
                aria-pressed={dateRange === range.id}
                onClick={() => {
                  setDateRange(range.id);
                  setExportMessage("");
                }}
                className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  dateRange === range.id
                    ? "bg-white text-[#5B18E6] shadow-sm"
                    : "text-[#475569] hover:bg-purple-100"
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportReport}
            disabled={isReportLoading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </header>

      {exportMessage && <p role="status" className="text-xs font-medium text-emerald-700">{exportMessage}</p>}

      <section aria-label="Sending summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MetricCard
          icon={Send}
          label="Emails sent"
          value={isReportLoading ? "—" : String(report.sent)}
          detail="In selected period"
        />
        <MetricCard
          icon={AlertTriangle}
          label="Failed sends"
          value={isReportLoading ? "—" : String(report.failed)}
          detail="In selected period"
        />
        <MetricCard
          icon={Clock3}
          label="In queue"
          value={isReportLoading ? "—" : String(report.queued)}
          detail="In selected period"
        />
        <MetricCard
          icon={CheckCircle2}
          label="Send success rate"
          value={isReportLoading ? "—" : report.successRate === null ? "—" : `${report.successRate}%`}
          detail="Sent ÷ completed sends"
        />
      </section>

      <p className="text-xs leading-relaxed text-[#64748B]">
        Date-based metrics use the latest 500 activity records loaded by the workspace. Campaign progress shows current saved totals, not a historical snapshot.
      </p>

      <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-purple-100 bg-[#FAF8FF] px-4 py-4 sm:px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
            <BarChart3 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#14092A]">Send outcomes by window</h3>
            <p className="text-xs text-[#64748B]">Based on activity in the selected period.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-[#64748B]">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Sending window</th>
                <th scope="col" className="px-4 py-3 font-semibold">Sent</th>
                <th scope="col" className="px-4 py-3 font-semibold">Failed</th>
                <th scope="col" className="px-4 py-3 font-semibold">In queue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-100">
              {report.batches.map((batch) => (
                <tr key={batch.name}>
                  <th scope="row" className="px-4 py-3 font-semibold text-[#14092A] sm:px-5">{batch.name}</th>
                  <td className="px-4 py-3 text-[#475569]">{batch.sent}</td>
                  <td className="px-4 py-3 text-[#475569]">{batch.failed}</td>
                  <td className="px-4 py-3 text-[#475569]">{batch.queued}</td>
                </tr>
              ))}
              {!isReportLoading && report.batches.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    No sending activity found for this period.
                  </td>
                </tr>
              )}
              {isReportLoading && (
                <tr>
                  <td colSpan={4} role="status" className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Loading report data…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="border-b border-purple-100 bg-[#FAF8FF] px-4 py-4 sm:px-5">
          <h3 className="text-sm font-bold text-[#14092A]">Campaign progress</h3>
          <p className="text-xs text-[#64748B]">Current saved totals across campaigns.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-[#64748B]">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Campaign</th>
                <th scope="col" className="px-4 py-3 font-semibold">Created by</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Sent / total</th>
                <th scope="col" className="px-4 py-3 font-semibold">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-100">
              {report.campaigns.map((campaign) => {
                const progress = campaign.total > 0
                  ? Math.min(100, Math.round((campaign.sent / campaign.total) * 100))
                  : 0;
                const statusClass = campaign.status === "Running"
                  ? "bg-emerald-50 text-emerald-700"
                  : campaign.status === "Paused"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-purple-50 text-[#6D28D9]";
                return (
                  <tr key={campaign.id}>
                    <th scope="row" className="max-w-[240px] px-4 py-3 font-semibold text-[#14092A] sm:px-5">
                      <span className="block truncate">{campaign.name}</span>
                    </th>
                    <td className="px-4 py-3 text-[#475569]">{campaign.createdBy}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass}`}>
                        {campaign.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#475569]">
                      {campaign.sent} / {campaign.total}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex min-w-24 items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-purple-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-xs font-semibold text-[#475569]">
                          {progress}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoading && report.campaigns.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    No campaigns to report yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
