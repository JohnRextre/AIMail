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
  Send,
  UserPlus,
  UserX,
} from "lucide-react";
import type { OwnerTab } from "../types";

type DateRangeKey = "7d" | "30d" | "1y";

interface TrendPoint {
  label: string;
  date: string;
  checked: number;
  sent: number;
}

const TREND_DATA: Record<DateRangeKey, TrendPoint[]> = {
  "7d": [
    { label: "Mon", date: "Mon, Nov 23", checked: 28, sent: 24 },
    { label: "Tue", date: "Tue, Nov 24", checked: 32, sent: 29 },
    { label: "Wed", date: "Wed, Nov 25", checked: 36, sent: 32 },
    { label: "Thu", date: "Thu, Nov 26", checked: 30, sent: 27 },
    { label: "Fri", date: "Fri, Nov 27", checked: 40, sent: 36 },
    { label: "Sat", date: "Sat, Nov 28", checked: 26, sent: 22 },
    { label: "Sun", date: "Sun, Nov 29", checked: 20, sent: 16 },
  ],
  "30d": [
    { label: "W1", date: "Nov 1–7", checked: 95, sent: 86 },
    { label: "W2", date: "Nov 8–14", checked: 110, sent: 98 },
    { label: "W3", date: "Nov 15–21", checked: 128, sent: 115 },
    { label: "W4", date: "Nov 22–28", checked: 152, sent: 139 },
  ],
  "1y": [
    { label: "Jan", date: "Jan 2026", checked: 328, sent: 294 },
    { label: "Feb", date: "Feb 2026", checked: 352, sent: 318 },
    { label: "Mar", date: "Mar 2026", checked: 386, sent: 351 },
    { label: "Apr", date: "Apr 2026", checked: 371, sent: 337 },
    { label: "May", date: "May 2026", checked: 405, sent: 369 },
    { label: "Jun", date: "Jun 2026", checked: 428, sent: 392 },
    { label: "Jul", date: "Jul 2026", checked: 446, sent: 410 },
    { label: "Aug", date: "Aug 2026", checked: 418, sent: 384 },
    { label: "Sep", date: "Sep 2026", checked: 463, sent: 429 },
    { label: "Oct", date: "Oct 2026", checked: 492, sent: 456 },
    { label: "Nov", date: "Nov 2026", checked: 525, sent: 487 },
    { label: "Dec", date: "Dec 2026", checked: 548, sent: 512 },
  ],
};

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
  if (action === "View Activity Logs") return "The 9:00 AM sending batch finished successfully. All 10 approved contacts received their email and no delivery errors were reported.";
  if (action === "View Blocked List") return "Two recipient addresses returned delivery failures. They were automatically added to the blocked list so future campaigns will not send to them.";
  if (action === "View Queue") return "The next batch is prepared with 7 contacts ready to send. Three additional contacts still need employee approval before they can be included.";
  return "The Clinic Booking Push campaign completed its full outreach list. All 20 contacts were reached and the campaign is now marked completed.";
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
}

export function OwnerOverviewTab({ onTabChange, onInviteEmployee }: OwnerOverviewTabProps) {
  const [range, setRange] = useState<DateRangeKey>("7d");
  const [tooltip, setTooltip] = useState<{
    index: number;
    type: "checked" | "sent";
  } | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<OwnerAlertPreview | null>(null);

  const trend = TREND_DATA[range];
  const W = 480;
  const H = 120;
  const maxY = range === "7d" ? 50 : range === "30d" ? 180 : 600;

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
                Active — Campaigns Running
              </p>
              <p className="mt-2 text-sm leading-relaxed text-purple-200">
                Next Batch:{" "}
                <span className="font-semibold text-white">
                  1:00 PM Today
                </span>{" "}
                · 10 contacts ready · 30–90s natural delay active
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
            <button
              type="button"
              onClick={() => onTabChange("campaigns")}
              className="min-h-11 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              View Campaigns
            </button>
            <button
              type="button"
              onClick={() => onTabChange("queue")}
              className="min-h-11 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              View Activity Logs
            </button>
          </div>
        </div>
      </div>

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
            {[
              {
                employee: "Maria Santos",
                campaign: "Bulacan Retail Outreach — Dec 2026",
                sent: 24,
                total: 30,
                status: "Running" as const,
              },
              {
                employee: "Ana Reyes",
                campaign: "Clinic Booking Push — Dec 2026",
                sent: 18,
                total: 20,
                status: "Completed" as const,
              },
              {
                employee: "Carlo Mendez",
                campaign: "Logistics & Fleet Pilot — Dec 2026",
                sent: 5,
                total: 15,
                status: "Waiting for Check" as const,
              },
            ].map((row) => {
              const pct = Math.round((row.sent / row.total) * 100);
              const statusColor =
                row.status === "Running"
                  ? "bg-emerald-100 text-emerald-700"
                  : row.status === "Completed"
                    ? "bg-purple-100 text-[#6D28D9]"
                    : "bg-amber-100 text-amber-700";
              return (
                <div key={row.campaign} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#14092A]">
                        {row.employee}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569] leading-snug">
                        {row.campaign}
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
            {[
              {
                window: "9:00 AM Batch",
                limit: 10,
                sent: 10,
                status: "Done" as const,
              },
              {
                window: "1:00 PM Batch",
                limit: 10,
                sent: 7,
                status: "Pending" as const,
              },
              {
                window: "4:00 PM Batch",
                limit: 10,
                sent: 0,
                status: "Upcoming" as const,
              },
            ].map((b) => {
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

      {/* Quick Stats Row is already shown at the top of the Owner workspace. */}
      <div className="hidden grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Sent This Week",
            value: "186",
            sub: "+18% vs last week",
            icon: Send,
            color: "text-emerald-600",
            bg: "bg-emerald-100",
            border: "border-t-emerald-500",
          },
          {
            label: "Active Campaigns",
            value: "2",
            sub: "Running right now",
            icon: Layers,
            color: "text-[#6D28D9]",
            bg: "bg-purple-100",
            border: "border-t-[#6D28D9]",
          },
          {
            label: "Waiting for Check",
            value: "2",
            sub: "Needs employee review",
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-100",
            border: "border-t-amber-500",
          },
          {
            label: "Unsubscribes / Bounces",
            value: "10",
            sub: "Auto-blocked from future sends",
            icon: UserX,
            color: "text-slate-500",
            bg: "bg-slate-100",
            border: "border-t-slate-400",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`rounded-2xl border border-purple-100/80 border-t-4 ${stat.border} bg-white p-4 shadow-sm`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  {stat.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg} ${stat.color}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#14092A]">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569]">{stat.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Alerts */}
      <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
        <div className="flex flex-col gap-2 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600"><AlertTriangle className="h-4 w-4" /></span>Recent Alerts & Notices</div>
          <span className="pl-10 text-[11px] font-medium text-[#64748B] sm:pl-0">Select an alert to view details</span>
        </div>
        <div className="space-y-2.5 p-3 sm:p-5">
          {[
            {
              icon: CheckCircle2,
              color: "text-emerald-500",
              iconBg: "bg-emerald-50",
              msg: "9:00 AM Batch completed — 10 emails sent with 100% delivery.",
              time: "Today, 9:34 AM",
              action: "View Activity Logs",
              tab: "queue" as OwnerTab,
            },
            {
              icon: AlertTriangle,
              color: "text-amber-500",
              iconBg: "bg-amber-50",
              msg: '2 emails failed delivery (bounced addresses). Added to Unsubscribes & Bounces.',
              time: "Today, 9:35 AM",
              action: "View Blocked List",
              tab: "bounces" as OwnerTab,
            },
            {
              icon: Clock,
              color: "text-[#6D28D9]",
              iconBg: "bg-purple-50",
              msg: "1:00 PM Batch is queued — 7 contacts ready, 3 pending approval.",
              time: "Today, 12:30 PM",
              action: "View Queue",
              tab: "queue" as OwnerTab,
            },
            {
              icon: CheckCircle2,
              color: "text-emerald-500",
              iconBg: "bg-emerald-50",
              msg: '"Clinic Booking Push — Dec 2026" campaign completed. All 20 contacts reached.',
              time: "Nov 27, 4:45 PM",
              action: "View Campaigns",
              tab: "campaigns" as OwnerTab,
            },
          ].map((alert, i) => {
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
                  <span className="mt-2 inline-flex min-h-8 items-center gap-1 rounded-lg bg-purple-50 px-2.5 text-[11px] font-bold text-[#6D28D9] transition-colors group-hover:bg-purple-100">
                    {alert.action}
                    <ChevronRight className="h-3.5 w-3.5" />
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
