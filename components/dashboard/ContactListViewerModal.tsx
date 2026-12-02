"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  FolderOpen,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PaginationFooter } from "./PaginationFooter";
import type { ContactRow, FilteredContactRow } from "./types";

interface ContactListViewerModalProps {
  title: string;
  contacts: ContactRow[];
  filteredContacts: FilteredContactRow[];
  onClose: () => void;
  /** Optional: when previewing a saved list before loading it into the campaign */
  onLoadList?: () => void;
  /** Optional: row-level add/edit/remove/restore actions */
  onAddContact?: (contact: Omit<ContactRow, "id">) => void;
  onUpdateContact?: (id: string, updates: Partial<ContactRow>) => void;
  onRemoveContact?: (
    id: string,
    reason: FilteredContactRow["reason"]
  ) => void;
  onRestoreFilteredContact?: (id: string) => void;
  onDeleteFilteredContact?: (id: string) => void;
}

const SHOW_OPTIONS = [5, 8, 10, 20] as const;

export function ContactListViewerModal({
  title,
  contacts,
  filteredContacts,
  onClose,
  onLoadList,
  onAddContact,
  onUpdateContact,
  onRemoveContact,
  onRestoreFilteredContact,
  onDeleteFilteredContact,
}: ContactListViewerModalProps) {
  const [modalTab, setModalTab] = useState<"valid" | "filtered">("valid");
  const [searchQuery, setSearchQuery] = useState("");
  const [showLimit, setShowLimit] = useState<number>(8);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addCompany, setAddCompany] = useState("");
  const [addContext, setAddContext] = useState("");
  const [editingContact, setEditingContact] = useState<ContactRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editCompany, setEditCompany] = useState("");
  const [editContext, setEditContext] = useState("");
  const [removingContact, setRemovingContact] = useState<ContactRow | null>(
    null
  );
  const [removeReason, setRemoveReason] =
    useState<FilteredContactRow["reason"]>("Duplicate Email");

  const canEditValid = Boolean(onUpdateContact && onRemoveContact);
  const canEditFiltered = Boolean(
    onRestoreFilteredContact && onDeleteFilteredContact
  );

  const duplicatesCount = filteredContacts.filter(
    (c) => c.reason === "Duplicate Email"
  ).length;
  const unsubscribedCount = filteredContacts.filter(
    (c) => c.reason === "Unsubscribed"
  ).length;

  const searchedContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.context.toLowerCase().includes(q)
    );
  }, [contacts, searchQuery]);

  const totalItems = searchedContacts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / showLimit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * showLimit;
  const visibleContacts = searchedContacts.slice(
    startIndex,
    startIndex + showLimit
  );
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(startIndex + visibleContacts.length, totalItems);

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="full-contacts-modal-title"
        className="fixed inset-0 z-[105] flex items-center justify-center p-4 sm:p-6"
      >
        <div
          aria-hidden="true"
          onClick={() => {
            setOpenMenuId(null);
            onClose();
          }}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
        />
        <div className="relative z-10 flex h-[82vh] max-h-[680px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
          {/* Modal Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white">
            <div className="min-w-0">
              <h3
                id="full-contacts-modal-title"
                className="truncate text-base font-bold"
              >
                {title}
              </h3>
              <p className="mt-0.5 text-xs text-purple-200/80">
                {contacts.length} Valid &bull; {duplicatesCount} Duplicate
                {duplicatesCount === 1 ? "" : "s"} Removed &bull;{" "}
                {unsubscribedCount} Unsubscribed Filtered
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onClose();
              }}
              aria-label="Close contact list modal"
              className="rounded-lg p-1.5 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex min-h-0 flex-1 flex-col gap-3.5 p-5 sm:p-6">
            {/* Tab Toggle + Search / Show Controls */}
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex rounded-xl border border-purple-200 bg-[#FAF8FF] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setModalTab("valid");
                    setOpenMenuId(null);
                    setCurrentPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    modalTab === "valid"
                      ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#14092A]"
                  }`}
                >
                  Valid Contacts ({contacts.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalTab("filtered");
                    setOpenMenuId(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    modalTab === "filtered"
                      ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#14092A]"
                  }`}
                >
                  Removed / Filtered Contacts ({filteredContacts.length})
                </button>
              </div>

              {modalTab === "valid" && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#475569]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Search name, email, company..."
                      className="w-52 rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-1.5 pl-8 pr-3 text-xs text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>

                  {onAddContact && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        setAddName("");
                        setAddEmail("");
                        setAddCompany("");
                        setAddContext("");
                        setIsAddContactOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-1.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Contact</span>
                    </button>
                  )}

                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14092A]">
                    <span>Show:</span>
                    <select
                      value={showLimit}
                      onChange={(e) => {
                        setShowLimit(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="rounded-xl border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14092A] focus:border-[#6D28D9] focus:outline-none"
                    >
                      {SHOW_OPTIONS.map((num) => (
                        <option key={num} value={num}>
                          {num}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>

            {/* Table Content (Fixed-height scrollable area) */}
            {modalTab === "valid" ? (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-purple-100">
                  {visibleContacts.length === 0 ? (
                    <div className="flex h-full min-h-[200px] items-center justify-center p-8 text-center text-xs text-[#475569]">
                      No contacts match your search.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 z-10 border-b border-purple-100 bg-purple-50 text-[#475569]">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Name</th>
                          <th className="px-4 py-2.5 font-semibold">Email</th>
                          <th className="px-4 py-2.5 font-semibold">Company</th>
                          <th className="px-4 py-2.5 font-semibold">Context</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-100/70">
                        {visibleContacts.map((c, idx) => {
                          const menuKey = `valid-${c.id}`;
                          const isMenuOpen = openMenuId === menuKey;
                          const openUpward =
                            visibleContacts.length > 2 &&
                            idx >= visibleContacts.length - 2;

                          return (
                            <tr
                              key={c.id}
                              className="hover:bg-[#FAF8FF]/70"
                            >
                              <td className="px-4 py-2 font-semibold text-[#14092A]">
                                {c.name}
                              </td>
                              <td className="px-4 py-2 text-[#475569]">
                                {c.email}
                              </td>
                              <td className="px-4 py-2 font-medium text-[#14092A]">
                                {c.company}
                              </td>
                              <td className="px-4 py-2 text-[#475569]">
                                {c.context}
                              </td>
                              <td className="px-4 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Valid
                                  </span>

                                  {canEditValid && (
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setOpenMenuId(
                                            isMenuOpen ? null : menuKey
                                          )
                                        }
                                        aria-label={`Actions for ${c.name}`}
                                        className="rounded-lg p-1 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
                                      >
                                        <MoreVertical className="h-4 w-4" />
                                      </button>

                                      {isMenuOpen && (
                                        <div
                                          className={`absolute right-0 z-30 w-36 overflow-hidden rounded-xl border border-purple-200 bg-white py-1 shadow-xl ${
                                            openUpward
                                              ? "bottom-full mb-1"
                                              : "top-full mt-1"
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setOpenMenuId(null);
                                              setEditingContact(c);
                                              setEditName(c.name);
                                              setEditEmail(c.email);
                                              setEditCompany(c.company);
                                              setEditContext(c.context);
                                            }}
                                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#14092A] transition-colors hover:bg-purple-50"
                                          >
                                            <Pencil className="h-3.5 w-3.5 text-[#6D28D9]" />
                                            <span>Edit</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setOpenMenuId(null);
                                              setRemovingContact(c);
                                              setRemoveReason(
                                                "Duplicate Email"
                                              );
                                            }}
                                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>Remove</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="shrink-0">
                  <PaginationFooter
                    currentPage={safePage}
                    totalPages={totalPages}
                    startItem={startItem}
                    endItem={endItem}
                    totalItems={totalItems}
                    itemLabel="contacts"
                    onPageChange={(page) => {
                      setOpenMenuId(null);
                      setCurrentPage(page);
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-purple-100">
                {filteredContacts.length === 0 ? (
                  <div className="flex h-full min-h-[200px] items-center justify-center p-8 text-center text-xs text-[#475569]">
                    No duplicate or unsubscribed contacts were found in this
                    list.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-purple-100 bg-purple-50 text-[#475569]">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Name</th>
                        <th className="px-4 py-2.5 font-semibold">Email</th>
                        <th className="px-4 py-2.5 font-semibold">Company</th>
                        <th className="px-4 py-2.5 font-semibold">
                          Filter Reason
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-100/70">
                      {filteredContacts.map((fc, idx) => {
                        const menuKey = `filtered-${fc.id}`;
                        const isMenuOpen = openMenuId === menuKey;
                        const openUpward =
                          filteredContacts.length > 2 &&
                          idx >= filteredContacts.length - 2;

                        return (
                          <tr key={fc.id} className="hover:bg-[#FAF8FF]/70">
                            <td className="px-4 py-2 font-semibold text-[#14092A]">
                              {fc.name}
                            </td>
                            <td className="px-4 py-2 text-[#475569]">
                              {fc.email}
                            </td>
                            <td className="px-4 py-2 font-medium text-[#14092A]">
                              {fc.company}
                            </td>
                            <td className="px-4 py-2">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                    fc.reason === "Duplicate Email"
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-red-50 text-red-600"
                                  }`}
                                >
                                  {fc.reason}
                                </span>

                                {canEditFiltered && (
                                  <div className="relative">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenMenuId(
                                          isMenuOpen ? null : menuKey
                                        )
                                      }
                                      aria-label={`Actions for ${fc.name}`}
                                      className="rounded-lg p-1 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </button>

                                    {isMenuOpen && (
                                      <div
                                        className={`absolute right-0 z-30 w-40 overflow-hidden rounded-xl border border-purple-200 bg-white py-1 shadow-xl ${
                                          openUpward
                                            ? "bottom-full mb-1"
                                            : "top-full mt-1"
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenMenuId(null);
                                            onRestoreFilteredContact?.(fc.id);
                                          }}
                                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#14092A] transition-colors hover:bg-purple-50"
                                        >
                                          <RotateCcw className="h-3.5 w-3.5 text-[#6D28D9]" />
                                          <span>Restore to Valid</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenMenuId(null);
                                            onDeleteFilteredContact?.(fc.id);
                                          }}
                                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                          <span>Delete</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Optional Load Footer (when previewing a saved list) */}
            {onLoadList && (
              <div className="flex shrink-0 items-center justify-end border-t border-purple-100 pt-3">
                <button
                  type="button"
                  onClick={onLoadList}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-opacity hover:opacity-95"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Load into Campaign</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Contact Modal */}
      {editingContact && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-contact-modal-title"
          className="fixed inset-0 z-[115] flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setEditingContact(null)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white">
              <h3 id="edit-contact-modal-title" className="text-sm font-bold">
                Edit Contact
              </h3>
              <button
                type="button"
                onClick={() => setEditingContact(null)}
                aria-label="Close edit contact modal"
                className="rounded-lg p-1 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onUpdateContact?.(editingContact.id, {
                  name: editName.trim() || editingContact.name,
                  email: editEmail.trim() || editingContact.email,
                  company: editCompany.trim() || editingContact.company,
                  context: editContext.trim() || editingContact.context,
                });
                setEditingContact(null);
              }}
              className="space-y-3.5 p-5"
            >
              <div>
                <label
                  htmlFor="edit-contact-name"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Name
                </label>
                <input
                  id="edit-contact-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-contact-email"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Email
                </label>
                <input
                  id="edit-contact-email"
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-contact-company"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Company
                </label>
                <input
                  id="edit-contact-company"
                  type="text"
                  required
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-contact-context"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Context
                </label>
                <input
                  id="edit-contact-context"
                  type="text"
                  required
                  value={editContext}
                  onChange={(e) => setEditContext(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-purple-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingContact(null)}
                  className="rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 hover:opacity-95"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Contact Modal (Select Reason) */}
      {removingContact && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-contact-modal-title"
          className="fixed inset-0 z-[115] flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setRemovingContact(null)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white">
              <h3 id="remove-contact-modal-title" className="text-sm font-bold">
                Remove Contact
              </h3>
              <button
                type="button"
                onClick={() => setRemovingContact(null)}
                aria-label="Close remove contact modal"
                className="rounded-lg p-1 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3">
                <p className="text-xs font-bold text-[#14092A]">
                  {removingContact.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  {removingContact.email} &bull; {removingContact.company}
                </p>
              </div>

              <div>
                <label
                  htmlFor="remove-contact-reason"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Select Reason
                </label>
                <select
                  id="remove-contact-reason"
                  value={removeReason}
                  onChange={(e) =>
                    setRemoveReason(
                      e.target.value as FilteredContactRow["reason"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                >
                  <option value="Duplicate Email">Duplicate Email</option>
                  <option value="Unsubscribed">Unsubscribed</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t border-purple-100 pt-3">
                <button
                  type="button"
                  onClick={() => setRemovingContact(null)}
                  className="rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveContact?.(removingContact.id, removeReason);
                    setRemovingContact(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove Contact</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Contact Modal */}
      {isAddContactOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-contact-modal-title"
          className="fixed inset-0 z-[115] flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setIsAddContactOpen(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white">
              <h3 id="add-contact-modal-title" className="text-sm font-bold">
                Add Contact
              </h3>
              <button
                type="button"
                onClick={() => setIsAddContactOpen(false)}
                aria-label="Close add contact modal"
                className="rounded-lg p-1 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!addName.trim() || !addEmail.trim()) return;
                onAddContact?.({
                  name: addName.trim(),
                  email: addEmail.trim(),
                  company: addCompany.trim() || "Independent",
                  context: addContext.trim() || "Added manually",
                });
                setIsAddContactOpen(false);
              }}
              className="space-y-3.5 p-5"
            >
              <div>
                <label
                  htmlFor="add-contact-name"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Name
                </label>
                <input
                  id="add-contact-name"
                  type="text"
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g., Marco Reyes"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="add-contact-email"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Email
                </label>
                <input
                  id="add-contact-email"
                  type="email"
                  required
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="e.g., marco@reyeshardware.ph"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="add-contact-company"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Company
                </label>
                <input
                  id="add-contact-company"
                  type="text"
                  required
                  value={addCompany}
                  onChange={(e) => setAddCompany(e.target.value)}
                  placeholder="e.g., Reyes Hardware"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="add-contact-context"
                  className="block text-xs font-semibold text-[#14092A]"
                >
                  Context
                </label>
                <input
                  id="add-contact-context"
                  type="text"
                  required
                  value={addContext}
                  onChange={(e) => setAddContext(e.target.value)}
                  placeholder="e.g., Local retail store in Malolos"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-purple-100 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddContactOpen(false)}
                  className="rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 hover:opacity-95"
                >
                  Add Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
