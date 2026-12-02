"use client";

import { useState } from "react";
import {
  Ban,
  ChevronDown,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import type { AdminBlockedContact, AdminBlockedSource } from "../types";

type SourceFilter = "All" | AdminBlockedSource;

const SOURCE_FILTERS: SourceFilter[] = [
  "All",
  "Clicked Unsubscribe Link",
  "Bounced / Failed",
  "Added Manually",
];

const REASON_BADGES: Record<AdminBlockedSource, string> = {
  "Clicked Unsubscribe Link":
    "border border-amber-200 bg-amber-100 text-amber-700",
  "Bounced / Failed": "border border-red-200 bg-red-100 text-red-600",
  "Added Manually": "border border-purple-200 bg-purple-100 text-[#6D28D9]",
};

interface AddBlockedModalProps {
  onClose: () => void;
  onAdd: (email: string, company: string) => void;
}

function AddBlockedModal({ onClose, onAdd }: AddBlockedModalProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter an email address to block.");
      return;
    }
    onAdd(email.trim(), company.trim() || "Unknown");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
      />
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
    </div>
  );
}

interface AdminUnsubscribedTabProps {
  contacts: AdminBlockedContact[];
  onAddBlocked: (email: string, company: string) => void;
  onRemoveBlocked: (id: string) => void;
}

export function AdminUnsubscribedTab({
  contacts,
  onAddBlocked,
  onRemoveBlocked,
}: AdminUnsubscribedTabProps) {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("All");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] =
    useState<AdminBlockedContact | null>(null);

  const filtered = contacts.filter((c) => {
    const matchSearch =
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.company.toLowerCase().includes(search.toLowerCase());
    const matchSource =
      sourceFilter === "All" || c.reason === sourceFilter;
    return matchSearch && matchSource;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);

  return (
    <div className="space-y-5">
      {/* Dark Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white shadow-lg shadow-purple-950/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex items-center gap-3">
          <Ban className="h-5 w-5 text-purple-300" />
          <div>
            <p className="text-sm font-bold">Unsubscribed List</p>
            <p className="text-xs text-purple-300">
              Contacts who opted out, bounced, or were blocked manually are
              protected from all future campaigns.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search by email or company…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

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
                Show: {n}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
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
            onClick={() => {
              setSourceFilter(s);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              sourceFilter === s
                ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm"
                : "bg-purple-50 text-[#475569] hover:bg-purple-100"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm">
        <table className="w-full min-w-[660px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="px-4 py-3">Email Address</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Date Added</th>
              <th className="px-4 py-3">Action</th>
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
                      {item.reason}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {item.dateAdded}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </td>
                </tr>
              ))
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
        itemLabel="blocked contacts"
        onPageChange={setPage}
      />

      {addModalOpen && (
        <AddBlockedModal
          onClose={() => setAddModalOpen(false)}
          onAdd={(email, company) => {
            onAddBlocked(email, company);
            setAddModalOpen(false);
          }}
        />
      )}

      {confirmRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={() => setConfirmRemove(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
            <div className="border-b border-purple-100 bg-purple-50/70 px-5 py-4">
              <h3 className="text-sm font-bold text-[#14092A]">
                Remove from Blocked List?
              </h3>
            </div>
            <div className="p-5">
              <p className="text-xs leading-relaxed text-[#475569]">
                Are you sure you want to remove{" "}
                <span className="font-semibold text-[#14092A]">
                  {confirmRemove.email}
                </span>{" "}
                from the unsubscribed list? They may receive future emails if
                uploaded again.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRemove(null)}
                  className="flex-1 rounded-xl border border-purple-200 bg-white py-2 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveBlocked(confirmRemove.id);
                    setConfirmRemove(null);
                  }}
                  className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Yes, Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
