"use client";

import { createPortal } from "react-dom";
import { Clock, X } from "lucide-react";
import type { QueueLogItem, QueueStatus } from "../types";

const STATUS_STYLES: Record<QueueStatus, string> = {
  "Approved / Queued": "border-purple-200 bg-purple-50 text-[#6D28D9]",
  Sent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Failed: "border-red-200 bg-red-50 text-red-700",
};

export function OwnerActivityDetailsModal({
  item,
  onClose,
  eyebrow = "Activity detail",
}: {
  item: QueueLogItem;
  onClose: () => void;
  eyebrow?: string;
}) {
  const modal = (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close activity details"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-activity-details-title"
        className="owner-portal-dialog relative z-10 flex h-[calc(100dvh-1.5rem)] max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-2xl sm:h-[min(82dvh,660px)]"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-5 text-white sm:px-7">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200">
              {eyebrow}
            </p>
            <h2
              id="owner-activity-details-title"
              className="mt-1 break-words text-xl font-bold sm:text-2xl"
            >
              {item.recipient}
            </h2>
            <p className="mt-1 text-sm text-purple-200/80">{item.company}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-xl p-2 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                Recipient
              </p>
              <p className="mt-1 font-semibold text-[#14092A]">
                {item.recipient}
              </p>
              <p className="break-all text-[#475569]">{item.email}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                Company
              </p>
              <p className="mt-1 font-semibold text-[#14092A]">
                {item.company}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                Checked by
              </p>
              <p className="mt-1 font-semibold text-[#14092A]">
                {item.checkedBy ?? "Not recorded"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1.5 font-semibold text-[#6D28D9]">
              <Clock className="h-3.5 w-3.5" />
              {item.scheduledBatch}
              {item.timestamp && ` · ${item.timestamp}`}
            </span>
            <span
              className={`rounded-full border px-3 py-1.5 font-semibold ${STATUS_STYLES[item.status]}`}
            >
              {item.status}
            </span>
          </div>

          {item.status === "Failed" && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span className="font-semibold">Failure reason:</span>{" "}
              {item.failureReason ?? "Mailbox full / Bounced"}
            </p>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Subject line
            </p>
            <p className="mt-1 text-base font-bold text-[#14092A]">
              {item.subject}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Email message
            </p>
            <div className="mt-2 min-h-32 whitespace-pre-wrap break-words rounded-2xl border border-purple-100 bg-white p-4 text-sm leading-relaxed text-[#475569]">
              {item.body ??
                "No message body was recorded for this activity."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document === "undefined"
    ? null
    : createPortal(modal, document.body);
}
