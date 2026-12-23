"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  ChevronRight,
  Layers,
  UserPlus,
} from "lucide-react";
import type {
  OwnerCampaignItem,
  OwnerAccountActivity,
  OwnerPendingDraftItem,
  OwnerTab,
  QueueLogItem,
} from "../types";

type DateRangeKey = "7d" | "30d" | "1y";

interface TrendPoint {
  label: string;
  date: string;
  checked: number;
  sent: number;
}

type OwnerAlertPreview = {
  icon: typeof CheckCircle2;
  color: string;
  iconBg: string;
  msg: string;
  time: string;
  action: string;
  tab: OwnerTab;
};

function getAlertDetails(action: string): string {
  if (action === "View Activity Logs") return "Activity totals are calculated from the latest queue records stored in the workspace.";
  if (action === "View Blocked List") return "Protected contacts are read from the workspace suppression list and are excluded from future sending.";
  if (action === "View Queue") return "Queued and pending draft totals are calculated from live queue and draft records.";
  return "This notice reflects live workspace activity.";
}

function formatWaitingDuration(createdAt: string): string {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return "Waiting";
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - created.getTime()) / 60000));
  if (elapsedMinutes < 60) return `${elapsedMinutes}m`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}h`;
  return `${Math.floor(elapsedHours / 24)}d`;
}

function buildSmoothPath(
  points: { x: number; y: number }[],
  w: number,
  h: number,
  maxY: number
): string {
  if (points.length < 2) return "";
  const toCoord = (p: { x: number; y: number }) => ({
    cx: (p.x / (points.length - 1)) * w,
    cy: h - (p.y / maxY) * h,
  });
  const coords = points.map(toCoord);
  let d = `M ${coords[0].cx} ${coords[0].cy}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cpx = (prev.cx + curr.cx) / 2;
    d += ` C ${cpx} ${prev.cy}, ${cpx} ${curr.cy}, ${curr.cx} ${curr.cy}`;
  }
  return d;
}

function buildAreaPath(
  points: { x: number; y: number }[],
  w: number,
  h: number,
  maxY: number
): string {
  const line = buildSmoothPath(points, w, h, maxY);
  if (!line) return "";
  const lastX = w;
  return `${line} L ${lastX} ${h} L 0 ${h} Z`;
}

interface OwnerOverviewTabProps {
  onTabChange: (tab: OwnerTab) => void;
  onInviteEmployee: () => void;
  onOpenPendingReviews: () => void;
  queueLogs: QueueLogItem[];
  campaigns: OwnerCampaignItem[];
  pendingDrafts: OwnerPendingDraftItem[];
  blockedCount: number;
  workActivity: OwnerAccountActivity[];
}

export function OwnerOverviewTab({
  onTabChange,
  onInviteEmployee,
  onOpenPendingReviews,
  queueLogs,
  campaigns,
  pendingDrafts,
  blockedCount,
  workActivity,
}: OwnerOverviewTabProps) {
  const [range, setRange] = useState<DateRangeKey>("7d");
  const [tooltip, setTooltip] = useState<{
    index: number;
    type: "checked" | "sent";
  } | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<OwnerAlertPreview | null>(null);

  const now = new Date();
  const trend: TrendPoint[] = range === "7d"
    ? Array.from({ length: 7 }, (_, index) => {
        const date = new Date(now);
        date.setDate(now.getDate() - (6 - index));
        const key = date.toDateString();
        const dayLogs = queueLogs.filter((log) => {
          const logDate = new Date(log.sortAt ?? log.timestamp ?? "");
          return !Number.isNaN(logDate.getTime()) && logDate.toDateString() === key;
        });
        return {
          label: date.toLocaleDateString(undefined, { weekday: "short" }),
          date: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
          checked: dayLogs.filter((log) => log.status !== "Failed").length,
          sent: dayLogs.filter((log) => log.status === "Sent").length,
        };
      })
    : range === "30d"
      ? Array.from({ length: 4 }, (_, index) => {
          const start = new Date(now);
          start.setDate(now.getDate() - (28 - index * 7));
          const end = new Date(start);
          end.setDate(start.getDate() + 6);
          const weekLogs = queueLogs.filter((log) => {
            const logDate = new Date(log.sortAt ?? log.timestamp ?? "");
            return !Number.isNaN(logDate.getTime()) && logDate >= start && logDate <= end;
          });
          return {
            label: `W${index + 1}`,
            date: `${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}–${end.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
            checked: weekLogs.filter((log) => log.status !== "Failed").length,
            sent: weekLogs.filter((log) => log.status === "Sent").length,
          };
        })
      : Array.from({ length: 12 }, (_, index) => {
          const monthDate = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
          const monthLogs = queueLogs.filter((log) => {
            const logDate = new Date(log.sortAt ?? log.timestamp ?? "");
            return !Number.isNaN(logDate.getTime())
              && logDate.getFullYear() === monthDate.getFullYear()
              && logDate.getMonth() === monthDate.getMonth();
          });
          return {
            label: monthDate.toLocaleDateString(undefined, { month: "short" }),
            date: monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
            checked: monthLogs.filter((log) => log.status !== "Failed").length,
            sent: monthLogs.filter((log) => log.status === "Sent").length,
          };
        });
  const W = 480;
  const H = 120;
  const maxY = range === "7d" ? 50 : range === "30d" ? 180 : 600;
  const queuedCount = queueLogs.filter((log) => log.status === "Approved / Queued").length;
  const sentCount = queueLogs.filter((log) => log.status === "Sent").length;
  const runningCampaignCount = campaigns.filter((campaign) => campaign.status === "Running").length;
  const waitingForCheck = pendingDrafts.length;
  const recentActivityAlerts: OwnerAlertPreview[] = workActivity.slice(0, 3).map((event) => ({
    icon: Activity,
    color: "text-[#6D28D9]",
    iconBg: "bg-purple-50",
    msg: `${event.actorName} — ${event.action}`,
    time: event.time,
    action: "View Activity Logs",
    tab: "queue",
  }));
  const oldestPendingDraft = pendingDrafts.reduce<OwnerPendingDraftItem | null>(
    (oldest, draft) =>
      !oldest || new Date(draft.createdAt).getTime() < new Date(oldest.createdAt).getTime()
        ? draft
        : oldest,
    null
  );
  const employeeCheckedCount = queueLogs.filter(
    (log) => log.checkedByRole === "Employee"
  ).length;

  const checkedPoints = trend.map((p, i) => ({ x: i, y: p.checked }));
  const sentPoints = trend.map((p, i) => ({ x: i, y: p.sent }));

  const toSvgX = (i: number) => (i / (trend.length - 1)) * W;
  const toSvgY = (v: number) => H - (v / maxY) * H;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Live Status Banner */}
      <div className="relative overflow-hidden rounded-[1.6rem] border border-[#38205F] bg-[#1B1030] p-5 text-white shadow-[0_16px_38px_rgba(27,16,48,0.18)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-purple-500/20 blur-3xl"
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20">
              <Activity className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-purple-300 uppercase tracking-wider">
                Company Outreach Status
              </p>
              <p className="mt-1 text-lg font-bold leading-snug text-white sm:text-xl">
                {runningCampaignCount > 0
                  ? `Active — ${runningCampaignCount} ${runningCampaignCount === 1 ? "Campaign" : "Campaigns"} Running`
                  : "Active — No Campaigns Running"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-purple-200">
                {queuedCount > 0
                  ? `${queuedCount} approved ${queuedCount === 1 ? "email" : "emails"} waiting in the send queue`
                  : "No approved emails are currently waiting"}
                {" · "}
                {waitingForCheck} pending {waitingForCheck === 1 ? "draft" : "drafts"} for review
                {" · "}
                {blockedCount} protected contacts
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={onInviteEmployee}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#A855F7] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-purple-950/20 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B1030]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite Employee
            </button>
          </div>
        </div>
      </div>

      {/* Review Progress */}
      <section className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6D28D9]">
                Team workflow
              </p>
              <h2 className="mt-1 text-lg font-bold text-[#14092A]">Review Progress</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Track drafts that are waiting for employee review.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPendingReviews}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-bold text-[#6D28D9] transition-colors hover:bg-purple-100"
          >
            Open pending reviews
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-px border-t border-[#EEE8F5] bg-[#EEE8F5] sm:grid-cols-3">
          <div className="bg-[#FCFAFF] px-5 py-4">
            <p className="text-xs font-semibold text-[#64748B]">Pending drafts</p>
            <p className="mt-1 text-2xl font-bold text-[#14092A]">{waitingForCheck}</p>
            <p className="mt-1 text-[11px] text-[#64748B]">Waiting for employee review</p>
          </div>
          <div className="bg-[#FCFAFF] px-5 py-4">
            <p className="text-xs font-semibold text-[#64748B]">Oldest waiting</p>
            <p className="mt-1 text-2xl font-bold text-[#14092A]">
              {oldestPendingDraft ? formatWaitingDuration(oldestPendingDraft.createdAt) : "—"}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">
              {oldestPendingDraft ? oldestPendingDraft.name : "No pending drafts"}
            </p>
          </div>
          <div className="bg-[#FCFAFF] px-5 py-4">
            <p className="text-xs font-semibold text-[#64748B]">Employee checked</p>
            <p className="mt-1 text-2xl font-bold text-[#14092A]">{employeeCheckedCount}</p>
            <p className="mt-1 text-[11px] text-[#64748B]">Queue items reviewed by employees</p>
          </div>
        </div>
      </section>

      {/* Outreach activity chart */}
      <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
        <div className="flex flex-col gap-3 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><BarChart3 className="h-4 w-4" /></span>
            Company Outreach Activity
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <button type="button" onClick={() => onTabChange("queue")} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-[#6D28D9] hover:bg-purple-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">
              View Activity Logs <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-1 rounded-xl bg-[#F3EFF8] p-1">
            {(["7d", "30d", "1y"] as DateRangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`min-h-9 rounded-lg px-3 py-1 text-[11px] font-semibold transition-colors sm:text-xs ${
                  range === r
                    ? "bg-white text-[#5B18E6] shadow-sm"
                    : "text-[#475569] hover:bg-purple-100"
                }`}
              >
                {r === "7d" ? "Last 7 Days" : r === "30d" ? "Last 30 Days" : "Last 1 Year"}
              </button>
            ))}
            </div>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          {/* Legend */}
          <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-[#475569] sm:text-xs">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-5 rounded-full bg-[#6D28D9]" />
              Drafts Checked & Approved
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-5 rounded-full bg-emerald-500" />
              Emails Sent
            </span>
          </div>

          {/* SVG Chart */}
          <div className="relative h-44 w-full overflow-hidden sm:h-64">
            <svg
              viewBox={`0 0 ${W} ${H + 32}`}
              className="h-full w-full"
              aria-label="Outreach activity chart"
            >
              <defs>
                <linearGradient id="ownerCheckedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="ownerSentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                <line
                  key={frac}
                  x1={0}
                  y1={H * (1 - frac)}
                  x2={W}
                  y2={H * (1 - frac)}
                  stroke="#E9D5FF"
                  strokeWidth="0.75"
                  strokeDasharray="4 4"
                />
              ))}

              {/* Checked area fill */}
              <path
                d={buildAreaPath(checkedPoints, W, H, maxY)}
                fill="url(#ownerCheckedGrad)"
              />
              {/* Sent area fill */}
              <path
                d={buildAreaPath(sentPoints, W, H, maxY)}
                fill="url(#ownerSentGrad)"
              />

              {/* Checked line */}
              <path
                d={buildSmoothPath(checkedPoints, W, H, maxY)}
                fill="none"
                stroke="#6D28D9"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Sent line */}
              <path
                d={buildSmoothPath(sentPoints, W, H, maxY)}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Hover dots + X labels */}
              {trend.map((p, i) => {
                const cx = toSvgX(i);
                const cyC = toSvgY(p.checked);
                const cyS = toSvgY(p.sent);
                const isHovC =
                  tooltip?.index === i && tooltip.type === "checked";
                const isHovS =
                  tooltip?.index === i && tooltip.type === "sent";
                return (
                  <g key={i}>
                    {/* Checked dot */}
                    <circle
                      cx={cx}
                      cy={cyC}
                      r={isHovC ? 6 : 4}
                      fill={isHovC ? "#6D28D9" : "#fff"}
                      stroke="#6D28D9"
                      strokeWidth="2"
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        setTooltip({ index: i, type: "checked" })
                      }
                      onMouseLeave={() => setTooltip(null)}
                    />
                    {/* Tooltip for checked */}
                    {isHovC && (
                      <g>
                        <rect
                          x={cx - 48}
                          y={cyC - 36}
                          width={96}
                          height={28}
                          rx={6}
                          fill="#14092A"
                          opacity={0.92}
                        />
                        <text
                          x={cx}
                          y={cyC - 22}
                          textAnchor="middle"
                          fill="#fff"
                          fontSize={9}
                          fontWeight="600"
                        >
                          {p.date}
                        </text>
                        <text
                          x={cx}
                          y={cyC - 12}
                          textAnchor="middle"
                          fill="#C4B5FD"
                          fontSize={9}
                        >
                          Checked: {p.checked}
                        </text>
                      </g>
                    )}

                    {/* Sent dot */}
                    <circle
                      cx={cx}
                      cy={cyS}
                      r={isHovS ? 6 : 4}
                      fill={isHovS ? "#10B981" : "#fff"}
                      stroke="#10B981"
                      strokeWidth="2"
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        setTooltip({ index: i, type: "sent" })
                      }
                      onMouseLeave={() => setTooltip(null)}
                    />
                    {/* Tooltip for sent */}
                    {isHovS && (
                      <g>
                        <rect
                          x={cx - 48}
                          y={cyS - 36}
                          width={96}
                          height={28}
                          rx={6}
                          fill="#14092A"
                          opacity={0.92}
                        />
                        <text
                          x={cx}
                          y={cyS - 22}
                          textAnchor="middle"
                          fill="#fff"
                          fontSize={9}
                          fontWeight="600"
                        >
                          {p.date}
                        </text>
                        <text
                          x={cx}
                          y={cyS - 12}
                          textAnchor="middle"
                          fill="#6EE7B7"
                          fontSize={9}
                        >
                          Sent: {p.sent}
                        </text>
                      </g>
                    )}

                    {/* X-axis label */}
                    <text
                      x={cx}
                      y={H + 18}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize={10}
                    >
                      {p.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className={`mt-2 grid ${trend.length > 7 ? "grid-cols-6" : "grid-cols-7"} gap-1 sm:hidden`}>
              {trend.map((point, index) => <button key={point.label} type="button" onClick={() => setTooltip({ index, type: "checked" })} className={`rounded-lg py-1.5 text-[10px] font-semibold ${tooltip?.index === index ? "bg-purple-100 text-[#6D28D9]" : "text-[#64748B] hover:bg-purple-50"}`}>{point.label}</button>)}
            </div>
          </div>
        </div>
      </div>

      {/* Campaign progress and sending schedule */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Campaign Progress by Team Member */}
        <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center justify-between gap-3 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 text-sm font-semibold text-[#14092A] sm:px-5">
            <div className="flex min-w-0 items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Layers className="h-4 w-4" /></span><span className="leading-snug">Campaign Progress by Team Member</span></div>
            <button type="button" onClick={() => onTabChange("campaigns")} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-[#6D28D9] hover:bg-purple-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">View Campaigns <ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
          <div className="divide-y divide-[#F1EDF5] p-4 sm:p-5">
            {(campaigns.length > 0 ? campaigns.slice(0, 3) : []).map((row) => {
              const pct = row.total > 0 ? Math.round((row.sent / row.total) * 100) : 0;
              const statusColor =
                row.status === "Running"
                  ? "bg-emerald-100 text-emerald-700"
                  : row.status === "Completed"
                    ? "bg-purple-100 text-[#6D28D9]"
                    : "bg-amber-100 text-amber-700";
              return (
                <div key={row.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#14092A]">
                        {row.createdBy}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569] leading-snug">
                        {row.name}
                      </p>
                    </div>
                    <span
                      className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColor}`}
                    >
                      {row.status}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="flex-1 overflow-hidden rounded-full bg-purple-100 h-2">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-[#475569]">
                      {row.sent} / {row.total} sent
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sending Schedule */}
        <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center justify-between gap-3 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 text-sm font-semibold text-[#14092A] sm:px-5">
            <div className="flex min-w-0 items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Clock className="h-4 w-4" /></span><span className="leading-snug">Sending Schedule</span></div>
            <button type="button" onClick={() => onTabChange("queue")} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-[#6D28D9] hover:bg-purple-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">View Activity Logs <ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
          <div className="divide-y divide-[#F1EDF5] p-4 sm:p-5">
            {["9:00 AM Batch", "1:00 PM Batch", "4:00 PM Batch"].map((windowName) => {
              const batchLogs = queueLogs.filter((log) => log.scheduledBatch === windowName);
              const sent = batchLogs.filter((log) => log.status === "Sent").length;
              const queued = batchLogs.filter((log) => log.status === "Approved / Queued").length;
              const b = {
                window: windowName,
                limit: Math.max(10, batchLogs.length),
                sent,
                status: sent > 0
                  ? ("Done" as const)
                  : queued > 0
                    ? ("Pending" as const)
                    : ("Upcoming" as const),
              };
              const pct = Math.round((b.sent / b.limit) * 100);
              const statusClr =
                b.status === "Done"
                  ? "bg-emerald-100 text-emerald-700"
                  : b.status === "Pending"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-slate-100 text-slate-500";
              const barClr =
                b.status === "Done"
                  ? "bg-emerald-500"
                  : b.status === "Pending"
                    ? "bg-amber-400"
                    : "bg-slate-300";
              return (
                <div key={b.window} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#14092A]">
                        {b.window}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569]">
                        Limit: {b.limit} contacts · Sent: {b.sent}
                      </p>
                    </div>
                    <span
                      className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusClr}`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="flex-1 overflow-hidden rounded-full bg-purple-100 h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${barClr}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-[#475569]">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
        <div className="flex flex-col gap-2 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600"><AlertTriangle className="h-4 w-4" /></span>Recent Alerts & Notices</div>
          <span className="pl-10 text-[11px] font-medium text-[#64748B] sm:pl-0">Select an alert to view details</span>
        </div>
        <div className="space-y-2.5 p-3 sm:p-5">
          {(recentActivityAlerts.length > 0 ? recentActivityAlerts : [
            {
              icon: CheckCircle2,
              color: "text-emerald-500",
              iconBg: "bg-emerald-50",
              msg: `${sentCount} emails sent across the workspace.`,
              time: "Live workspace data",
              action: "View Activity Logs",
              tab: "sendQueue" as OwnerTab,
            },
            {
              icon: AlertTriangle,
              color: "text-amber-500",
              iconBg: "bg-amber-50",
              msg: `${blockedCount} protected contacts are blocked from future sends.`,
              time: "Live workspace data",
              action: "View Blocked List",
              tab: "bounces" as OwnerTab,
            },
            {
              icon: Clock,
              color: "text-[#6D28D9]",
              iconBg: "bg-purple-50",
              msg: `${queuedCount} approved emails are queued and ${waitingForCheck} drafts need review.`,
              time: "Live workspace data",
              action: "View Queue",
              tab: "queue" as OwnerTab,
            },
          ]).map((alert, i) => {
            const Icon = alert.icon;
            return (
              <button
                type="button"
                onClick={() => setSelectedAlert(alert)}
                key={i}
                className="group flex min-h-20 w-full items-start gap-3 rounded-2xl border border-[#E8E1F2] bg-white p-3.5 text-left transition-colors hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:items-center sm:p-4"
              >
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${alert.iconBg} sm:mt-0`}>
                  <Icon className={`h-4 w-4 ${alert.color}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="text-sm font-semibold leading-snug text-[#14092A]">{alert.msg}</span>
                    <span className="shrink-0 text-[11px] text-[#64748B]">{alert.time}</span>
                  </span>
                </span>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#6D28D9] sm:mt-0" />
              </button>
            );
          })}
        </div>
      </div>
      {selectedAlert && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <button type="button" aria-label="Close alert details" onClick={() => setSelectedAlert(null)} className="absolute inset-0 h-full w-full" />
          <section className="owner-portal-dialog relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-purple-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start gap-3"><selectedAlert.icon className={`mt-0.5 h-5 w-5 shrink-0 ${selectedAlert.color}`} /><div><p className="text-xs font-bold uppercase tracking-wide text-[#6D28D9]">Alert details</p><h2 className="mt-1 text-base font-bold leading-snug text-[#14092A]">{selectedAlert.msg}</h2><p className="mt-1 text-xs text-[#64748B]">{selectedAlert.time}</p></div></div>
            <div className="mt-5 rounded-xl bg-[#FAF8FF] p-4 text-sm leading-relaxed text-[#475569]">{getAlertDetails(selectedAlert.action)}</div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setSelectedAlert(null)} className="rounded-xl border border-purple-200 px-4 py-2.5 text-sm font-semibold text-[#475569]">Close</button><button type="button" onClick={() => { onTabChange(selectedAlert.tab); setSelectedAlert(null); }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white">{selectedAlert.action}<ChevronRight className="h-4 w-4" /></button></div>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}
