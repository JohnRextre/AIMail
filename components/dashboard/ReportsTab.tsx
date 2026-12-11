"use client";

import { useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  Download,
  Mail,
  Send,
} from "lucide-react";

type DateRangeKey = "7d" | "30d" | "month";

interface TrendPoint {
  label: string;
  date: string;
  sent: number;
  approved: number;
}

interface BatchPoint {
  window: string;
  totalSent: number;
  deliveryRate: number;
}

interface TopTemplateStat {
  title: string;
  timesUsed: number;
  sent: number;
  percent: number;
}

interface RangeDataset {
  totalSent: number;
  growthLabel: string;
  deliveryRate: string;
  deliveredBreakdown: string;
  draftsApproved: number;
  reviewedNote: string;
  sendMix: string;
  maxY: number;
  yTicks: number[];
  trend: TrendPoint[];
  batchPerformance: BatchPoint[];
  topTemplates: TopTemplateStat[];
}

const REPORT_DATASETS: Record<DateRangeKey, RangeDataset> = {
  "7d": {
    totalSent: 186,
    growthLabel: "+18% vs last week",
    deliveryRate: "97.8%",
    deliveredBreakdown: "182 sent • 4 failed",
    draftsApproved: 192,
    reviewedNote: "100% reviewed before sending",
    sendMix: "164 Batch • 22 Manual",
    maxY: 45,
    yTicks: [0, 15, 30, 45],
    trend: [
      { label: "Mon", date: "Mon, Nov 23", sent: 22, approved: 24 },
      { label: "Tue", date: "Tue, Nov 24", sent: 28, approved: 29 },
      { label: "Wed", date: "Wed, Nov 25", sent: 31, approved: 33 },
      { label: "Thu", date: "Thu, Nov 26", sent: 26, approved: 27 },
      { label: "Fri", date: "Fri, Nov 27", sent: 35, approved: 36 },
      { label: "Sat", date: "Sat, Nov 28", sent: 24, approved: 23 },
      { label: "Sun", date: "Sun, Nov 29", sent: 20, approved: 20 },
    ],
    batchPerformance: [
      { window: "9:00 AM Batch", totalSent: 68, deliveryRate: 98 },
      { window: "1:00 PM Batch", totalSent: 64, deliveryRate: 97 },
      { window: "4:00 PM Batch", totalSent: 54, deliveryRate: 99 },
    ],
    topTemplates: [
      {
        title: "Custom Website & System Intro",
        timesUsed: 14,
        sent: 84,
        percent: 92,
      },
      {
        title: "Follow-Up Check-In",
        timesUsed: 9,
        sent: 56,
        percent: 68,
      },
      {
        title: "Booking & Inventory System Offer",
        timesUsed: 7,
        sent: 46,
        percent: 54,
      },
    ],
  },
  "30d": {
    totalSent: 742,
    growthLabel: "+24% vs prior 30 days",
    deliveryRate: "98.1%",
    deliveredBreakdown: "728 sent • 14 failed",
    draftsApproved: 760,
    reviewedNote: "100% reviewed before sending",
    sendMix: "658 Batch • 84 Manual",
    maxY: 160,
    yTicks: [0, 40, 80, 120, 160],
    trend: [
      { label: "Nov 1", date: "Nov 1 – Nov 5", sent: 95, approved: 98 },
      { label: "Nov 6", date: "Nov 6 – Nov 10", sent: 110, approved: 114 },
      { label: "Nov 11", date: "Nov 11 – Nov 15", sent: 118, approved: 121 },
      { label: "Nov 16", date: "Nov 16 – Nov 20", sent: 105, approved: 107 },
      { label: "Nov 21", date: "Nov 21 – Nov 25", sent: 132, approved: 136 },
      { label: "Nov 26", date: "Nov 26 – Nov 28", sent: 98, approved: 99 },
      { label: "Nov 29", date: "Nov 29 – Nov 30", sent: 84, approved: 85 },
    ],
    batchPerformance: [
      { window: "9:00 AM Batch", totalSent: 270, deliveryRate: 98 },
      { window: "1:00 PM Batch", totalSent: 256, deliveryRate: 97 },
      { window: "4:00 PM Batch", totalSent: 216, deliveryRate: 99 },
    ],
    topTemplates: [
      {
        title: "Custom Website & System Intro",
        timesUsed: 48,
        sent: 320,
        percent: 95,
      },
      {
        title: "Follow-Up Check-In",
        timesUsed: 34,
        sent: 242,
        percent: 74,
      },
      {
        title: "Booking & Inventory System Offer",
        timesUsed: 25,
        sent: 180,
        percent: 58,
      },
    ],
  },
  month: {
    totalSent: 688,
    growthLabel: "+15% vs last month",
    deliveryRate: "98.0%",
    deliveredBreakdown: "674 sent • 14 failed",
    draftsApproved: 704,
    reviewedNote: "100% reviewed before sending",
    sendMix: "610 Batch • 78 Manual",
    maxY: 160,
    yTicks: [0, 40, 80, 120, 160],
    trend: [
      { label: "Wk 1", date: "Week 1 (Nov 1–7)", sent: 108, approved: 112 },
      { label: "Wk 2", date: "Week 2 (Nov 8–14)", sent: 124, approved: 128 },
      { label: "Wk 3", date: "Week 3 (Nov 15–21)", sent: 116, approved: 118 },
      { label: "Wk 4", date: "Week 4 (Nov 22–28)", sent: 142, approved: 145 },
      { label: "Fri", date: "Nov 27", sent: 76, approved: 78 },
      { label: "Sat", date: "Nov 28", sent: 64, approved: 65 },
      { label: "Sun", date: "Nov 29", sent: 58, approved: 58 },
    ],
    batchPerformance: [
      { window: "9:00 AM Batch", totalSent: 248, deliveryRate: 98 },
      { window: "1:00 PM Batch", totalSent: 232, deliveryRate: 97 },
      { window: "4:00 PM Batch", totalSent: 208, deliveryRate: 99 },
    ],
    topTemplates: [
      {
        title: "Custom Website & System Intro",
        timesUsed: 44,
        sent: 295,
        percent: 90,
      },
      {
        title: "Follow-Up Check-In",
        timesUsed: 31,
        sent: 215,
        percent: 72,
      },
      {
        title: "Booking & Inventory System Offer",
        timesUsed: 22,
        sent: 178,
        percent: 56,
      },
    ],
  },
};

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "month", label: "This Month" },
];

interface ReportsTabProps {
  onExportSummary: () => void;
}

export function ReportsTab({ onExportSummary }: ReportsTabProps) {
  const [dateRange, setDateRange] = useState<DateRangeKey>("7d");
  const [hoveredIndex, setHoveredIndex] = useState<number>(4);
  const [hoveredBatchIndex, setHoveredBatchIndex] = useState<number>(0);

  const data = REPORT_DATASETS[dateRange];

  const handleExportSummary = () => {
    const escapeCsv = (value: string | number) =>
      `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ["Report Range", RANGE_OPTIONS.find((option) => option.key === dateRange)?.label ?? dateRange],
      ["Total Emails Sent", data.totalSent],
      ["Delivery Success Rate", data.deliveryRate],
      ["Drafts Checked & Approved", data.draftsApproved],
      ["Batch vs. Manual Sends", data.sendMix],
    ];
    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aemail-report-${dateRange}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onExportSummary();
  };

  // Primary SVG Chart Geometry (800 x 260)
  const chartW = 800;
  const chartH = 260;
  const padLeft = 52;
  const padRight = 28;
  const padTop = 22;
  const padBottom = 38;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const getX = (idx: number, total: number) =>
    padLeft + (idx / Math.max(1, total - 1)) * plotW;
  const getY = (val: number) =>
    padTop + plotH - (val / data.maxY) * plotH;

  const sentPoints = data.trend.map((p, idx) => ({
    x: getX(idx, data.trend.length),
    y: getY(p.sent),
    ...p,
  }));

  const approvedPoints = data.trend.map((p, idx) => ({
    x: getX(idx, data.trend.length),
    y: getY(p.approved),
    ...p,
  }));

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    return pts.reduce((acc, pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = pts[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    }, "");
  };

  const sentLinePath = buildSmoothPath(sentPoints);
  const sentAreaPath = `${sentLinePath} L ${sentPoints[sentPoints.length - 1].x} ${
    padTop + plotH
  } L ${sentPoints[0].x} ${padTop + plotH} Z`;
  const approvedLinePath = buildSmoothPath(approvedPoints);

  const activePoint = sentPoints[hoveredIndex] ?? sentPoints[0];

  // Secondary Batch SVG Chart Geometry (420 x 190)
  const bW = 420;
  const bH = 190;
  const bPadL = 44;
  const bPadR = 36;
  const bPadT = 22;
  const bPadB = 34;
  const bPlotW = bW - bPadL - bPadR;
  const bPlotH = bH - bPadT - bPadB;

  const batchPoints = data.batchPerformance.map((b, idx) => ({
    x: bPadL + (idx / Math.max(1, data.batchPerformance.length - 1)) * bPlotW,
    yDelivery: bPadT + bPlotH - ((b.deliveryRate - 94) / 6) * bPlotH,
    ...b,
  }));

  const batchDeliveryPath = buildSmoothPath(
    batchPoints.map((p) => ({ x: p.x, y: p.yDelivery }))
  );
  const batchAreaPath = `${batchDeliveryPath} L ${
    batchPoints[batchPoints.length - 1].x
  } ${bPadT + bPlotH} L ${batchPoints[0].x} ${bPadT + bPlotH} Z`;
  const activeBatch = batchPoints[hoveredBatchIndex] ?? batchPoints[0];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6D28D9]">
            Outreach analytics
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#14092A] sm:text-2xl">
            Outreach performance
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Track email checking, batch sending, and delivery results.
          </p>
        </div>
      </div>

      {/* Outbound analytics summary */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-[1.4rem] border border-[#38205F] bg-[#1B1030] p-4 text-white shadow-[0_12px_34px_rgba(20,9,42,0.12)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-purple-500/20 blur-2xl"
          />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-purple-200">
              Total Emails Sent
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20">
              <Send className="h-4 w-4" />
            </span>
          </div>
          <p className="relative mt-2 text-2xl font-bold tracking-tight">
            {data.totalSent}
          </p>
          <span className="relative mt-1 inline-block rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            {data.growthLabel}
          </span>
        </div>

        <div className="rounded-[1.4rem] border border-[#E8E1F2] bg-white p-4 shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Delivery Rate
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#14092A]">
            {data.deliveryRate}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            {data.deliveredBreakdown}
          </p>
        </div>

        <div className="rounded-[1.4rem] border border-[#E8E1F2] bg-white p-4 shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Drafts Approved
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
              <CheckSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#14092A]">
            {data.draftsApproved}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#6D28D9]">
            {data.reviewedNote}
          </p>
        </div>

        <div className="rounded-[1.4rem] border border-[#E8E1F2] bg-white p-4 shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Send Mix
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
              <Mail className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-base font-bold leading-tight tracking-tight text-[#14092A] sm:text-lg">
            {data.sendMix}
          </p>
        </div>
      </div>

      {/* Delivery status and report export */}
      <div className="relative overflow-hidden rounded-[1.6rem] border border-[#38205F] bg-[#1B1030] p-4 text-white shadow-[0_16px_38px_rgba(27,16,48,0.18)] sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20">
              <Activity className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                Delivery performance
              </p>
              <p className="mt-1 text-lg font-bold leading-snug text-white sm:text-xl">
                {data.deliveryRate} delivery success rate
              </p>
              <p className="mt-2 text-sm leading-relaxed text-purple-200">
                {data.deliveredBreakdown} · {data.draftsApproved} drafts
                approved · {data.sendMix}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#A855F7] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-purple-950/20 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B1030]"
          >
            <Download className="h-4 w-4" />
            <span>Export Summary</span>
          </button>
        </div>
      </div>

      {/* Primary Smooth Line Graph — Emails Checked vs. Emails Sent Trend */}
      <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
        <div className="flex flex-col gap-3 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
              <BarChart3 className="h-4 w-4" />
            </span>
            Emails Checked vs. Emails Sent Trend
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <div
              role="group"
              aria-label="Report date range"
              className="flex items-center gap-1 rounded-xl bg-[#F3EFF8] p-1"
            >
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={dateRange === opt.key}
                  onClick={() => setDateRange(opt.key)}
                  className={`min-h-9 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-colors sm:px-3 sm:text-xs ${
                    dateRange === opt.key
                      ? "bg-white text-[#5B18E6] shadow-sm"
                      : "text-[#475569] hover:bg-purple-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-[#475569] sm:text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-5 rounded-full bg-[#6D28D9]" />
              Emails Sent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-5 rounded-full bg-emerald-500" />
              Drafts Checked &amp; Approved
            </span>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EEE8F5] bg-[#FCFAFF] px-3.5 py-2 text-xs">
            <span className="font-semibold text-[#14092A]">
              {activePoint.date}
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-semibold text-emerald-700">
                Drafts Approved: {activePoint.approved}
              </span>
              <span className="font-semibold text-[#6D28D9]">
                Emails Sent: {activePoint.sent}
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-auto w-full min-w-[520px]"
              role="img"
              aria-label="Emails Checked vs Emails Sent Trend Line Chart"
            >
              <defs>
                <linearGradient id="purpleAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal dashed gridlines + Y-axis labels */}
              {data.yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke="#E9D5FF"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#64748B] text-[11px] font-medium"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Vertical guide line on hovered point */}
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={padTop + plotH}
                stroke="#6D28D9"
                strokeOpacity="0.25"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />

              {/* Soft purple area fill under Emails Sent */}
              <path d={sentAreaPath} fill="url(#purpleAreaFill)" />

              {/* Drafts Checked & Approved Line (#10B981 dashed) */}
              <path
                d={approvedLinePath}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />

              {/* Emails Sent Line (#6D28D9 solid) */}
              <path
                d={sentLinePath}
                fill="none"
                stroke="#6D28D9"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Interactive Data Point Dots & X-axis labels */}
              {sentPoints.map((pt, idx) => {
                const approvedPt = approvedPoints[idx];
                const isSelected = idx === hoveredIndex;
                return (
                  <g
                    key={pt.label}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onClick={() => setHoveredIndex(idx)}
                  >
                    <rect
                      x={pt.x - 24}
                      y={padTop}
                      width={48}
                      height={plotH + 28}
                      fill="transparent"
                    />
                    <circle
                      cx={approvedPt.x}
                      cy={approvedPt.y}
                      r={isSelected ? 5.5 : 4}
                      fill={isSelected ? "#10B981" : "#FFFFFF"}
                      stroke="#10B981"
                      strokeWidth={2.5}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6 : 4.5}
                      fill={isSelected ? "#5B18E6" : "#FFFFFF"}
                      stroke="#6D28D9"
                      strokeWidth={isSelected ? 3 : 2.5}
                    />
                    <text
                      x={pt.x}
                      y={chartH - 10}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isSelected
                          ? "fill-[#5B18E6] font-bold"
                          : "fill-[#64748B] font-medium"
                      }`}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Two Side-by-Side Analytics Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Card — Daily Batch Window Delivery Trend */}
        <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center justify-between gap-3 border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#14092A]">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                <Activity className="h-4 w-4" />
              </span>
              <h3 className="leading-snug">
                Daily Batch Window Delivery Trend
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6D28D9]">
              <span className="h-2 w-2 rounded-full bg-[#6D28D9]" />
              <span className="whitespace-nowrap">Delivery Rate %</span>
            </span>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EEE8F5] bg-[#FCFAFF] px-3 py-2 text-xs">
              <span className="font-semibold text-[#14092A]">
                {activeBatch.window}
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <span className="font-semibold text-[#14092A]">
                  Sent: {activeBatch.totalSent} emails
                </span>
                <span className="font-semibold text-emerald-600">
                  Delivery Rate: {activeBatch.deliveryRate}%
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${bW} ${bH}`}
              className="h-auto w-full"
              role="img"
              aria-label="Daily Batch Window Delivery Trend Chart"
            >
              <defs>
                <linearGradient id="batchAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[94, 97, 100].map((pct, i) => {
                const y = bPadT + ((100 - pct) / 6) * bPlotH;
                return (
                  <g key={pct}>
                    <line
                      x1={bPadL}
                      y1={y}
                      x2={bW - bPadR}
                      y2={y}
                      stroke="#E9D5FF"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={bPadL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#64748B] text-[10px] font-medium"
                    >
                      {pct}%
                    </text>
                    {i === -1 && <g />}
                  </g>
                );
              })}

              <path d={batchAreaPath} fill="url(#batchAreaFill)" />

              <path
                d={batchDeliveryPath}
                fill="none"
                stroke="#6D28D9"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {batchPoints.map((pt, idx) => {
                const isSelected = idx === hoveredBatchIndex;
                return (
                  <g
                    key={pt.window}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredBatchIndex(idx)}
                    onClick={() => setHoveredBatchIndex(idx)}
                  >
                    <rect
                      x={pt.x - 42}
                      y={bPadT}
                      width={84}
                      height={bPlotH + 26}
                      fill="transparent"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.yDelivery}
                      r={isSelected ? 6.5 : 4.5}
                      fill={isSelected ? "#5B18E6" : "#FFFFFF"}
                      stroke="#6D28D9"
                      strokeWidth="2.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.yDelivery - 10}
                      textAnchor="middle"
                      className="fill-[#5B18E6] text-[10px] font-bold"
                    >
                      {pt.deliveryRate}%
                    </text>
                    <text
                      x={pt.x}
                      y={bH - 10}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isSelected
                          ? "fill-[#5B18E6] font-bold"
                          : "fill-[#64748B] font-medium"
                      }`}
                    >
                      {pt.window}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Card — Most Used Saved Drafts */}
        <div className="overflow-hidden rounded-[1.6rem] border border-[#E8E1F2] bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="border-b border-[#EEE8F5] bg-[#FCFAFF] px-4 py-4 sm:px-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                <Mail className="h-4 w-4" />
              </span>
              Most Used Saved Drafts
            </h3>
          </div>

          <div className="space-y-4 p-5 pb-6">
            {data.topTemplates.map((tpl, idx) => (
              <div
                key={tpl.title}
                className="rounded-xl border border-purple-100/80 bg-[#FAF8FF] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-bold text-[#14092A]">
                      {tpl.title}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                    Used {tpl.timesUsed} times
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs text-[#475569]">
                  <span>{tpl.sent} emails sent</span>
                  <span className="font-semibold text-[#5B18E6]">
                    {tpl.percent}% usage share
                  </span>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-purple-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
                    style={{ width: `${tpl.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
