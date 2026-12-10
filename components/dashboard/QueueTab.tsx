"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Edit3, Search, Send } from "lucide-react";
import { EditDraftModal } from "./EditDraftModal";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import type { DraftItem, QueueLogItem, SavedEmailItem } from "./types";

interface QueueTabProps {
  logs: QueueLogItem[];
  savedEmails: SavedEmailItem[];
  onSend: (id: string) => void;
  onMoveBack: (item: QueueLogItem) => void;
  onSaveChanges: (id: string, subject: string, body: string) => void;
  onSaveToLibrary: (item: SavedEmailItem) => void;
}

const BATCH_FILTERS = ["All", "9:00 AM Batch", "1:00 PM Batch", "4:00 PM Batch"];
const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

export function QueueTab({ logs, savedEmails, onSend, onMoveBack, onSaveChanges, onSaveToLibrary }: QueueTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [batchFilter, setBatchFilter] = useState("All");
  const [showLimit, setShowLimit] = useState<number>(5);
  const [activeQueueId, setActiveQueueId] = useState<string | null>(null);
  const [sendItem, setSendItem] = useState<QueueLogItem | null>(null);
  const [moveBackItem, setMoveBackItem] = useState<QueueLogItem | null>(null);

  const queuedLogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return logs.filter((item) => {
      if (item.status !== "Approved / Queued") return false;
      const matchesBatch = batchFilter === "All" || item.scheduledBatch === batchFilter;
      const matchesSearch = !query || [item.recipient, item.email, item.company, item.subject].some((value) => value.toLowerCase().includes(query));
      return matchesBatch && matchesSearch;
    });
  }, [batchFilter, logs, searchQuery]);

  const visibleLogs = queuedLogs.slice(0, showLimit);
  const activeQueueItem = logs.find((item) => item.id === activeQueueId) ?? null;
  const activeDraft: DraftItem | null = activeQueueItem ? {
    id: activeQueueItem.id,
    name: activeQueueItem.recipient,
    email: activeQueueItem.email,
    company: activeQueueItem.company,
    context: activeQueueItem.scheduledBatch,
    subject: activeQueueItem.subject,
    body: activeQueueItem.body ?? "This approved draft is ready for its scheduled company-email batch.",
  } : null;

  const saveQueueDraft = (updates: Partial<DraftItem>) => {
    if (!activeQueueItem) return;
    onSaveChanges(activeQueueItem.id, updates.subject ?? activeQueueItem.subject, updates.body ?? activeQueueItem.body ?? "");
    setActiveQueueId(null);
  };

  const saveQueueDraftToLibrary = (updates: Partial<DraftItem>) => {
    if (!activeQueueItem) return;
    const subject = updates.subject ?? activeQueueItem.subject;
    const body = updates.body ?? activeQueueItem.body ?? "";
    onSaveChanges(activeQueueItem.id, subject, body);
    onSaveToLibrary({ id: `saved-queue-${activeQueueItem.id}`, title: subject, tag: "Website & System Offer", subject, body, createdAt: "Just now" });
  };

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-xl font-bold text-white">Send Queue</h2><p className="mt-1 text-sm text-purple-200/80">Review approved drafts scheduled for company-email batches. Click <span className="font-semibold text-white">Check</span> to edit details or <span className="font-semibold text-white">Send Now</span> to send immediately.</p></div>
          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">{logs.filter((item) => item.status === "Approved / Queued").length} Approved &amp; Queued</span>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" /><input type="text" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search name, company, email, or subject..." className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-2 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20" /></div>
          <OwnerSelect
            value={showLimit}
            options={SHOW_OPTIONS}
            onChange={setShowLimit}
            ariaLabel={`Show ${showLimit} queued drafts`}
            containerClassName="w-[132px]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {BATCH_FILTERS.map((filter) => {
            const isActive = batchFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={isActive}
                onClick={() => setBatchFilter(filter)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      {visibleLogs.length === 0 ? <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm"><CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" /><h3 className="mt-3 text-base font-semibold text-[#14092A]">Queue is clear</h3><p className="mt-1 text-sm text-[#475569]">Approved drafts will appear here before their scheduled batch.</p></div> : <div className="space-y-3">{visibleLogs.map((item) => <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm transition-all hover:border-purple-300 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0 flex-1 space-y-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-[#14092A]">{item.recipient}</span><span className="text-xs text-[#475569]">({item.email})</span><span className="text-xs font-medium text-[#14092A]">&bull; {item.company}</span><span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-[#6D28D9]">{item.scheduledBatch}</span></div><p className="truncate text-xs text-[#475569]"><span className="font-semibold text-[#14092A]">Subject:</span> {item.subject}</p></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={() => setActiveQueueId(item.id)} className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"><Edit3 className="h-3.5 w-3.5" /><span>Check</span></button><button type="button" onClick={() => setSendItem(item)} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98]"><Send className="h-3.5 w-3.5" /><span>Send Now</span></button></div></div>)}</div>}

      {activeDraft && activeQueueItem && <EditDraftModal draft={activeDraft} savedEmails={savedEmails} mode="queue" onSaveAndClose={saveQueueDraft} onSaveToLibrary={saveQueueDraftToLibrary} onSaveAndApprove={saveQueueDraft} onReject={() => setMoveBackItem(activeQueueItem)} onMoveBack={() => setMoveBackItem(activeQueueItem)} />}

      {sendItem && typeof document !== "undefined" ? createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl sm:p-8"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><AlertTriangle className="h-5 w-5" /></div><h2 className="mt-5 text-2xl font-bold text-[#14092A]">Send Email Now?</h2><div className="mt-5 space-y-4"><p className="text-sm leading-6 text-[#475569]">This draft is already scheduled to send automatically during the <strong className="text-[#14092A]">{sendItem.scheduledBatch}</strong>.</p><div className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4"><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D28D9]">Sending to</p><p className="mt-2 text-sm font-bold text-[#14092A]">{sendItem.recipient}</p><p className="mt-1 break-all text-sm text-[#475569]">{sendItem.email}</p><p className="mt-3 border-t border-purple-100 pt-3 text-xs text-[#64748B]"><span className="font-semibold text-[#475569]">From company email:</span> hello@fsudolab.com</p></div><p className="text-sm leading-6 text-[#475569]">Send this email immediately and bypass the scheduled batch?</p></div><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setSendItem(null)} className="rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-bold text-[#475569] hover:bg-purple-50">Cancel</button><button type="button" onClick={() => { onSend(sendItem.id); setSendItem(null); }} className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-bold text-white">Yes, Send Now</button></div></div></div>, document.body) : null}

      {moveBackItem && typeof document !== "undefined" ? createPortal(<div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl sm:p-8"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-[#6D28D9]"><Edit3 className="h-5 w-5" /></div><h2 className="mt-5 text-2xl font-bold text-[#14092A]">Move Draft Back?</h2><p className="mt-3 text-sm leading-6 text-[#475569]">This will remove <strong className="text-[#14092A]">{moveBackItem.recipient}</strong>&apos;s approved draft from the Send Queue and return it to Pending Check for another review.</p><div className="mt-4 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4"><p className="text-xs font-semibold text-[#14092A]">{moveBackItem.subject}</p><p className="mt-1 text-xs text-[#64748B]">{moveBackItem.email} · {moveBackItem.scheduledBatch}</p></div><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setMoveBackItem(null)} className="rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-bold text-[#475569] hover:bg-purple-50">Cancel</button><button type="button" onClick={() => { onMoveBack(moveBackItem); setMoveBackItem(null); setActiveQueueId(null); }} className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-bold text-white">Move Back to Pending</button></div></div></div>, document.body) : null}
    </div>
  );
}
