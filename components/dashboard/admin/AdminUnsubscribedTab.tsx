"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Ban,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "../owner/OwnerSelect";
import type { AdminBlockedContact, AdminBlockedSource } from "../types";

type SourceFilter = "All" | AdminBlockedSource;
type SortFilter = "newest" | "oldest" | "email" | "company";

const SOURCE_FILTERS: SourceFilter[] = [
  "All",
  "Clicked Unsubscribe Link",
  "Bounced / Failed",
  "Added Manually",
];

const SOURCE_LABELS: Record<AdminBlockedSource, string> = {
  "Clicked Unsubscribe Link": "Unsubscribed",
  "Bounced / Failed": "Invalid / Bounced",
  "Added Manually": "Added Manually",
};

const SORT_OPTIONS: OwnerSelectOption<SortFilter>[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "email", label: "Email A–Z" },
  { value: "company", label: "Company A–Z" },
];

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 8, 10, 20].map(
  (count) => ({
    value: count,
    label: `Show ${count}`,
  })
);

const REASON_BADGES: Record<AdminBlockedSource, string> = {
  "Clicked Unsubscribe Link":
    "border border-amber-200 bg-amber-100 text-amber-700",
  "Bounced / Failed": "border border-red-200 bg-red-100 text-red-600",
  "Added Manually": "border border-purple-200 bg-purple-100 text-[#6D28D9]",
};

interface AddBlockedModalProps {
  onClose: () => void;
  onAdd: (email: string, company: string, reason: string) => void;
}

function AddBlockedModal({ onClose, onAdd }: AddBlockedModalProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter an email address to block.");
      return;
    }
    if (!reason.trim()) { setError("Please choose or enter a reason."); return; }
    onAdd(email.trim(), company.trim() || "Unknown", reason.trim());
  };

  return typeof document !== "undefined" ? createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <button type="button" aria-label="Close dialog" onClick={onClose} className="absolute inset-0 h-full w-full" />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
          <h3 className="text-sm font-bold text-[#14092A]">
            Add Blocked Email
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-100 hover:text-[#14092A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              Email Address
            </label>
            <input
              type="email"
              placeholder="e.g., contact@example.ph"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              Company Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Bulacan Builders"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]" htmlFor="blocked-reason">Reason</label>
            <input id="blocked-reason" list="blocked-reason-options" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Choose or type a reason" className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20" />
            <datalist id="blocked-reason-options"><option value="Clicked Unsubscribe Link" /><option value="Bounced / Failed" /><option value="Spam complaint" /><option value="Added Manually" /></datalist>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-purple-200 bg-white py-2.5 text-xs font-semibold text-[#475569] hover:bg-purple-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-600/20 hover:opacity-90"
            >
              Block Email
            </button>
          </div>
        </form>
      </div>
    </div>, document.body) : null;
}

interface AdminUnsubscribedTabProps {
  contacts: AdminBlockedContact[];
  isLoading: boolean;
  loadError: string | null;
  onAddBlocked: (email: string, company: string, reason: string) => void;
}

export function AdminUnsubscribedTab({
  contacts,
  isLoading,
  loadError,
  onAddBlocked,
}: AdminUnsubscribedTabProps) {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("All");
  const [showCount, setShowCount] = useState(8);
  const [sortFilter, setSortFilter] = useState<SortFilter>("newest");
  const [page, setPage] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const filtered = contacts.filter((c) => {
    const matchSearch =
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.company.toLowerCase().includes(search.toLowerCase());
    const matchSource =
      sourceFilter === "All" || c.reason === sourceFilter;
    return matchSearch && matchSource;
  });

  const dateValue = (value: string) => {
    if (value === "Just Now") return Number.MAX_SAFE_INTEGER;
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  };
  const sorted = [...filtered].sort((left, right) => {
    if (sortFilter === "newest" || sortFilter === "oldest") {
      const difference = dateValue(left.dateAdded) - dateValue(right.dateAdded);
      return (sortFilter === "newest" ? -difference : difference) ||
        left.email.localeCompare(right.email);
    }

    const leftValue = sortFilter === "email" ? left.email : left.company;
    const rightValue = sortFilter === "email" ? right.email : right.company;
    return leftValue.localeCompare(rightValue) ||
      left.email.localeCompare(right.email);
  });

  const countForSource = (source: SourceFilter) =>
    source === "All"
      ? contacts.length
      : contacts.filter((contact) => contact.reason === source).length;
  const sourceLabel = (source: SourceFilter) =>
    source === "All" ? "All" : SOURCE_LABELS[source];

  const totalPages = Math.max(1, Math.ceil(sorted.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = sorted.slice(start, start + showCount);

  return (
    <div className="space-y-5">
      <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
            <Ban className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                Admin workspace
              </p>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2 py-1 text-[10px] font-semibold text-white sm:px-3 sm:py-1.5 sm:text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-200" />
                {contacts.length} protected contacts
              </span>
            </div>
            <h2 className="text-lg font-bold sm:text-xl">
              Unsubscribes &amp; Bounces
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
              Keep opted-out and undeliverable contacts protected from future
              email sends.
            </p>
          </div>
        </div>
      </header>

      {isLoading && (
        <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800">
          Loading the saved blocked-contact list…
        </p>
      )}
      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {loadError} Manual additions cannot be saved until the list is available.
        </p>
      )}

      <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#14092A]">
            Automatic protection list
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
            Contacts here are marked Auto-Blocked. The database and send
            pipeline must enforce this list before production emails are sent.
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_132px_208px_auto]">
        <div className="relative col-span-2 min-w-0 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search by email or company…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        <OwnerSelect
          value={showCount}
          options={SHOW_OPTIONS}
          onChange={(count) => {
            setShowCount(count);
            setPage(1);
          }}
          ariaLabel={`Show ${showCount} contacts`}
          containerClassName="w-full"
        />

        <OwnerSelect
          value={sortFilter}
          options={SORT_OPTIONS}
          onChange={(sort) => {
            setSortFilter(sort);
            setPage(1);
          }}
          ariaLabel={`Sort contacts by ${SORT_OPTIONS.find((option) => option.value === sortFilter)?.label ?? sortFilter}`}
          prefix="Sort:"
          containerClassName="w-full"
        />

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="col-span-2 inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90 lg:col-span-1"
        >
          <Plus className="h-4 w-4" />
          Add Blocked Email
        </button>
      </div>

      {/* Source Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {SOURCE_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sourceFilter === s}
            onClick={() => {
              setSourceFilter(s);
              setPage(1);
            }}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              sourceFilter === s
                ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
            }`}
          >
            {sourceLabel(s)}
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                sourceFilter === s
                  ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                  : "bg-purple-50 text-[#6D28D9]"
              }`}
            >
              {countForSource(s)}
            </span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
        <table className="w-full min-w-[660px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="px-4 py-3">Contact Email</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Date Recorded</th>
              <th className="px-4 py-3">Protection Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-50">
            {pageItems.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                >
                  No blocked contacts match your search or filter.
                </td>
              </tr>
            ) : (
              pageItems.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-purple-50/30"
                >
                  <td className="px-4 py-3 font-medium text-[#14092A]">
                    {item.email}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">{item.company}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${REASON_BADGES[item.reason]}`}
                    >
                      {SOURCE_LABELS[item.reason]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {item.dateAdded}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Auto-Blocked
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#94A3B8] shadow-sm">
            No blocked contacts match your search or filter.
          </div>
        ) : (
          pageItems.map((item) => (
            <article
              key={`mobile-${item.id}`}
              className="rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all text-sm font-bold text-[#14092A]">
                    {item.email}
                  </p>
                  <p className="mt-1 break-words text-xs text-[#64748B]">
                    {item.company}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[#6D28D9]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Auto-Blocked
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-purple-100 pt-3">
                <span
                  className={`inline-flex max-w-full whitespace-normal rounded-full px-2.5 py-1 text-[10px] font-semibold ${REASON_BADGES[item.reason]}`}
                >
                  {SOURCE_LABELS[item.reason]}
                </span>
                <span className="text-[11px] text-[#64748B]">
                  Recorded {item.dateAdded}
                </span>
              </div>
            </article>
          ))
        )}
      </div>

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={sorted.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, sorted.length)}
        totalItems={sorted.length}
        itemLabel="blocked contacts"
        onPageChange={setPage}
      />

      {addModalOpen && (
        <AddBlockedModal
          onClose={() => setAddModalOpen(false)}
          onAdd={(email, company, reason) => {
            onAddBlocked(email, company, reason);
            setAddModalOpen(false);
          }}
        />
      )}

    </div>
  );
}
