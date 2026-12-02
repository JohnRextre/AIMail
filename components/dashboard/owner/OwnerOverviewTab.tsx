"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Layers,
  Send,
  UserX,
} from "lucide-react";
import type { OwnerTab } from "../types";

type DateRangeKey = "7d" | "30d";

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
};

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
}

export function OwnerOverviewTab({ onTabChange }: OwnerOverviewTabProps) {
  const [range, setRange] = useState<DateRangeKey>("7d");
  const [tooltip, setTooltip] = useState<{
    index: number;
    type: "checked" | "sent";
  } | null>(null);

  const trend = TREND_DATA[range];
  const W = 480;
  const H = 120;
  const maxY = range === "7d" ? 50 : 180;

  const checkedPoints = trend.map((p, i) => ({ x: i, y: p.checked }));
  const sentPoints = trend.map((p, i) => ({ x: i, y: p.sent }));

  const toSvgX = (i: number) => (i / (trend.length - 1)) * W;
  const toSvgY = (v: number) => H - (v / maxY) * H;

  return (
    <div className="space-y-6">
      {/* Live Status Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-purple-300 uppercase tracking-wider">
                Company Outreach Status
              </p>
              <p className="mt-0.5 text-lg font-bold text-white">
                Active — Campaigns Running
              </p>
              <p className="mt-1 text-sm text-purple-200">
                Next Batch:{" "}
                <span className="font-semibold text-white">
                  1:00 PM Today
                </span>{" "}
                · 10 contacts ready · 30–90s natural delay active
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onTabChange("campaigns")}
              className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              View Campaigns
            </button>
            <button
              type="button"
              onClick={() => onTabChange("queue")}
              className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              View Sending Logs
            </button>
          </div>
        </div>
      </div>

      {/* SVG Line Chart: Outreach Volume */}
      <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
            <BarChart3 className="h-4 w-4 text-[#6D28D9]" />
            Company Outreach Volume
          </div>
          <div className="flex items-center gap-1">
            {(["7d", "30d"] as DateRangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  range === r
                    ? "bg-[#6D28D9] text-white"
                    : "text-[#475569] hover:bg-purple-100"
                }`}
              >
                {r === "7d" ? "Last 7 Days" : "Last 30 Days"}
              </button>
            ))}
          </div>
        </div>
        <div className="p-5">
          {/* Legend */}
          <div className="mb-4 flex flex-wrap gap-4 text-xs font-semibold text-[#475569]">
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
          <div className="relative w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${W} ${H + 32}`}
              className="w-full"
              aria-label="Outreach volume line chart"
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
          </div>
        </div>
      </div>

      {/* Campaign Progress + Batch Window Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Campaign Progress by Team Member */}
        <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-purple-100 bg-purple-50/70 px-5 py-4 text-sm font-semibold text-[#14092A]">
            <Layers className="h-4 w-4 text-[#6D28D9]" />
            Campaign Progress by Team Member
          </div>
          <div className="divide-y divide-purple-50 p-5">
            {[
              {
                employee: "Maria Santos",
                campaign: "Bulacan Retail Outreach — Nov 2024",
                sent: 24,
                total: 30,
                status: "Running" as const,
              },
              {
                employee: "Ana Reyes",
                campaign: "Clinic Booking Push — Nov 2024",
                sent: 18,
                total: 20,
                status: "Completed" as const,
              },
              {
                employee: "Carlo Mendez",
                campaign: "Logistics & Fleet Pilot — Nov 2024",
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

        {/* Batch Window Health */}
        <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-purple-100 bg-purple-50/70 px-5 py-4 text-sm font-semibold text-[#14092A]">
            <Clock className="h-4 w-4 text-[#6D28D9]" />
            Batch Window Health
          </div>
          <div className="divide-y divide-purple-50 p-5">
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

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
      <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-purple-100 bg-purple-50/70 px-5 py-4 text-sm font-semibold text-[#14092A]">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Recent Alerts & Notices
        </div>
        <div className="divide-y divide-purple-50 p-5">
          {[
            {
              icon: CheckCircle2,
              color: "text-emerald-500",
              msg: "9:00 AM Batch completed — 10 emails sent with 100% delivery.",
              time: "Today, 9:34 AM",
            },
            {
              icon: AlertTriangle,
              color: "text-amber-500",
              msg: '2 emails failed delivery (bounced addresses). Added to Unsubscribes & Bounces.',
              time: "Today, 9:35 AM",
            },
            {
              icon: Clock,
              color: "text-[#6D28D9]",
              msg: "1:00 PM Batch is queued — 7 contacts ready, 3 pending approval.",
              time: "Today, 12:30 PM",
            },
            {
              icon: CheckCircle2,
              color: "text-emerald-500",
              msg: '"Clinic Booking Push — Nov 2024" campaign completed. All 20 contacts reached.',
              time: "Nov 27, 4:45 PM",
            },
          ].map((alert, i) => {
            const Icon = alert.icon;
            return (
              <div
                key={i}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${alert.color}`}
                />
                <div className="min-w-0">
                  <p className="text-xs text-[#14092A]">{alert.msg}</p>
                  <p className="mt-0.5 text-[11px] text-[#475569]">
                    {alert.time}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
