"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Eye,
  FileSpreadsheet,
  Pencil,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { ContactListViewerModal } from "./ContactListViewerModal";
import { PaginationFooter } from "./PaginationFooter";
import type {
  ContactRow,
  FilteredContactRow,
  SavedContactList,
} from "./types";

interface SavedContactListsTabProps {
  savedContactLists: SavedContactList[];
  activeListName: string | null;
  onLoadSavedList: (list: SavedContactList) => void;
  onRenameSavedList: (id: string, newName: string) => void;
  onDeleteSavedList: (id: string) => void;
  onAddContact: (listId: string, contact: Omit<ContactRow, "id">) => void;
  onUpdateContact: (
    listId: string,
    contactId: string,
    updates: Partial<ContactRow>
  ) => void;
  onRemoveContact: (
    listId: string,
    contactId: string,
    reason: FilteredContactRow["reason"]
  ) => void;
  onRestoreFilteredContact: (listId: string, filteredId: string) => void;
  onDeleteFilteredContact: (listId: string, filteredId: string) => void;
}

const SHOW_OPTIONS = [5, 8, 10, 20] as const;

export function SavedContactListsTab({
  savedContactLists,
  activeListName,
  onLoadSavedList,
  onRenameSavedList,
  onDeleteSavedList,
  onAddContact,
  onUpdateContact,
  onRemoveContact,
  onRestoreFilteredContact,
  onDeleteFilteredContact,
}: SavedContactListsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showLimit, setShowLimit] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [previewListId, setPreviewListId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const previewList =
    savedContactLists.find((l) => l.id === previewListId) ?? null;

  const filteredLists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedContactLists;
    return savedContactLists.filter(
      (list) =>
        list.name.toLowerCase().includes(q) ||
        list.contacts.some(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.company.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q)
        )
    );
  }, [savedContactLists, searchQuery]);

  const totalItems = filteredLists.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / showLimit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * showLimit;
  const visibleLists = filteredLists.slice(startIndex, startIndex + showLimit);
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(startIndex + visibleLists.length, totalItems);

  const startRename = (list: SavedContactList) => {
    setRenamingId(list.id);
    setRenameValue(list.name);
  };

  const commitRename = (id: string) => {
    if (renameValue.trim()) {
      onRenameSavedList(id, renameValue.trim());
    }
    setRenamingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Dark Midnight Purple Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">
              Saved Contact Lists
            </h2>
            <p className="mt-1 text-sm text-purple-200/80">
              View, edit, or update your saved CSV contact lists before loading
              them into a campaign.
            </p>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">
            <Users className="h-3.5 w-3.5" />
            {savedContactLists.length} Saved Lists
          </span>
        </div>
      </div>

      {/* Search & Show Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search saved list name or contact..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-2 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14092A]">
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

      {/* Saved Contact Lists Cards */}
      {visibleLists.length === 0 ? (
        <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
          <FileSpreadsheet className="mx-auto h-10 w-10 text-[#6D28D9]" />
          <h3 className="mt-3 text-base font-semibold text-[#14092A]">
            {savedContactLists.length === 0
              ? "No saved contact lists yet"
              : "No matching contact lists"}
          </h3>
          <p className="mt-1 text-sm text-[#475569]">
            {savedContactLists.length === 0
              ? "Upload a CSV in Campaign & AI Setup and click Save Contact List."
              : "Try clearing your search query."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleLists.map((list) => {
            const dupCount = list.filteredContacts.filter(
              (c) => c.reason === "Duplicate Email"
            ).length;
            const unsubCount = list.filteredContacts.filter(
              (c) => c.reason === "Unsubscribed"
            ).length;
            const isLoaded = activeListName === list.name;
            const isRenaming = renamingId === list.id;

            return (
              <div
                key={list.id}
                className="flex flex-col gap-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm transition-all hover:border-purple-300 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  {isRenaming ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitRename(list.id);
                          } else if (e.key === "Escape") {
                            setRenamingId(null);
                          }
                        }}
                        autoFocus
                        aria-label="New saved list name"
                        className="w-full max-w-xs rounded-xl border border-[#6D28D9] bg-[#FAF8FF] px-3 py-1.5 text-sm font-semibold text-[#14092A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(list.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-95"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-[#14092A]">
                        {list.name}
                      </span>
                      {isLoaded && (
                        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                          Active in Campaign
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-[#475569]">
                    {list.contacts.length} valid contacts &bull; {dupCount}{" "}
                    duplicates &bull; {unsubCount} unsubscribed &bull; Saved{" "}
                    {list.uploadedAt}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewListId(list.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-opacity hover:opacity-95"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View List</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startRename(list)}
                    aria-label={`Rename ${list.name}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-[#6D28D9] hover:bg-purple-50 hover:text-[#6D28D9]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSavedList(list.id)}
                    aria-label={`Delete ${list.name}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        totalItems={totalItems}
        itemLabel="lists"
        onPageChange={(page) => setCurrentPage(page)}
      />

      {/* Saved List Viewer Modal (Edit, Remove, Add Contact, and Load into Campaign) */}
      {previewList && (
        <ContactListViewerModal
          title={previewList.name}
          contacts={previewList.contacts}
          filteredContacts={previewList.filteredContacts}
          onClose={() => setPreviewListId(null)}
          onLoadList={() => {
            onLoadSavedList(previewList);
            setPreviewListId(null);
          }}
          onAddContact={(contact) => onAddContact(previewList.id, contact)}
          onUpdateContact={(contactId, updates) =>
            onUpdateContact(previewList.id, contactId, updates)
          }
          onRemoveContact={(contactId, reason) =>
            onRemoveContact(previewList.id, contactId, reason)
          }
          onRestoreFilteredContact={(filteredId) =>
            onRestoreFilteredContact(previewList.id, filteredId)
          }
          onDeleteFilteredContact={(filteredId) =>
            onDeleteFilteredContact(previewList.id, filteredId)
          }
        />
      )}
    </div>
  );
}
