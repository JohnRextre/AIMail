"use client";

import { useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  Bold,
  Check,
  CheckCircle2,
  Copy,
  LayoutGrid,
  Link2,
  List,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  Send,
  X,
} from "lucide-react";
import { PaginationFooter } from "./PaginationFooter";
import {
  SAMPLE_CONTACTS,
  type ContactRow,
  type DraftItem,
  type SavedEmailItem,
  type SavedEmailTag,
} from "./types";

interface SavedLibraryTabProps {
  savedEmails: SavedEmailItem[];
  contacts: ContactRow[];
  onSaveToPendingCheck: (draft: Omit<DraftItem, "id">) => void;
  onSendManually: (payload: {
    recipient: string;
    email: string;
    company: string;
    subject: string;
    body: string;
  }) => void;
  onAddSavedEmail: (item: Omit<SavedEmailItem, "id" | "createdAt">) => void;
  onUpdateSavedEmail: (
    id: string,
    updates: Omit<SavedEmailItem, "id" | "createdAt">
  ) => void;
}

type TagFilter = "All" | SavedEmailTag;

const PRESET_CATEGORIES = [
  "Website & System Offer",
  "Follow-Up",
  "Partnership",
] as const;

const SHOW_OPTIONS = [4, 8, 12] as const;

function applyPlaceholders(text: string, name: string, company: string): string {
  const safeName = name.trim() || "[Name]";
  const safeCompany = company.trim() || "[Company]";
  return text
    .replaceAll("[Name]", safeName)
    .replaceAll("[Company]", safeCompany);
}

export function SavedLibraryTab({
  savedEmails,
  contacts,
  onSaveToPendingCheck,
  onSendManually,
  onAddSavedEmail,
  onUpdateSavedEmail,
}: SavedLibraryTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [tagFilter, setTagFilter] = useState<TagFilter>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showLimit, setShowLimit] = useState<number>(4);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Create / Edit Saved Email Modal state
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null
  );
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateTag, setTemplateTag] = useState<string>(
    "Website & System Offer"
  );
  const [customCategory, setCustomCategory] = useState("");
  const [templateSubject, setTemplateSubject] = useState("");
  const [templateBody, setTemplateBody] = useState("");

  // Campaign Draft Composer Modal ("Use in Campaign") state
  const [composerTemplate, setComposerTemplate] =
    useState<SavedEmailItem | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string>("custom");
  const [recipientName, setRecipientName] = useState("");
  const [recipientCompany, setRecipientCompany] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [composerError, setComposerError] = useState("");

  const availableContacts = contacts.length > 0 ? contacts : SAMPLE_CONTACTS;

  const tagFilters = useMemo(() => {
    const customTags = Array.from(
      new Set(
        savedEmails
          .map((item) => item.tag)
          .filter(
            (tag) =>
              !(PRESET_CATEGORIES as readonly string[]).includes(tag)
          )
      )
    );
    return ["All", ...PRESET_CATEGORIES, ...customTags] as TagFilter[];
  }, [savedEmails]);

  const filteredEmails = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return savedEmails.filter((item) => {
      const matchesTag = tagFilter === "All" || item.tag === tagFilter;
      if (!matchesTag) return false;
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.subject.toLowerCase().includes(query) ||
        item.body.toLowerCase().includes(query)
      );
    });
  }, [savedEmails, searchQuery, tagFilter]);

  const totalItems = filteredEmails.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / showLimit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * showLimit;
  const visibleEmails = filteredEmails.slice(
    startIndex,
    startIndex + showLimit
  );
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(startIndex + visibleEmails.length, totalItems);

  const handleCopy = async (item: SavedEmailItem) => {
    const text = `Subject: ${item.subject}\n\n${item.body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback if browser blocks access
    }
    setCopiedId(item.id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === item.id ? null : prev));
    }, 2000);
  };

  const openCreateModal = () => {
    setEditingTemplateId(null);
    setTemplateTitle("");
    setTemplateTag("Website & System Offer");
    setCustomCategory("");
    setTemplateSubject("");
    setTemplateBody("");
    setIsTemplateModalOpen(true);
  };

  const openEditModal = (item: SavedEmailItem) => {
    setEditingTemplateId(item.id);
    setTemplateTitle(item.title);
    const isPreset = (PRESET_CATEGORIES as readonly string[]).includes(item.tag);
    if (isPreset) {
      setTemplateTag(item.tag);
      setCustomCategory("");
    } else {
      setTemplateTag("Others");
      setCustomCategory(item.tag);
    }
    setTemplateSubject(item.subject);
    setTemplateBody(item.body);
    setIsTemplateModalOpen(true);
  };

  const appendTemplateSnippet = (snippet: string, inline = false) => {
    if (inline) {
      const spacer =
        templateBody.length === 0 || templateBody.endsWith(" ") || templateBody.endsWith("\n")
          ? ""
          : " ";
      setTemplateBody(`${templateBody}${spacer}${snippet}`);
      return;
    }
    const separator =
      templateBody.endsWith("\n") || templateBody.length === 0 ? "" : "\n";
    setTemplateBody(`${templateBody}${separator}${snippet}`);
  };

  const handleTemplateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !templateTitle.trim() ||
      !templateSubject.trim() ||
      !templateBody.trim()
    ) {
      return;
    }

    const resolvedTag: SavedEmailTag =
      templateTag === "Others"
        ? customCategory.trim() || "Others"
        : templateTag;

    const payload = {
      title: templateTitle.trim(),
      tag: resolvedTag,
      subject: templateSubject.trim(),
      body: templateBody.trim(),
    };

    if (editingTemplateId) {
      onUpdateSavedEmail(editingTemplateId, payload);
    } else {
      onAddSavedEmail(payload);
      setCurrentPage(1);
    }
    setIsTemplateModalOpen(false);
  };

  const openCampaignComposer = (template: SavedEmailItem) => {
    const firstContact = availableContacts[0];
    setComposerTemplate(template);
    setComposerError("");
    if (firstContact) {
      setSelectedContactId(firstContact.id);
      setRecipientName(firstContact.name);
      setRecipientCompany(firstContact.company);
      setRecipientEmail(firstContact.email);
      setDraftSubject(
        applyPlaceholders(
          template.subject,
          firstContact.name,
          firstContact.company
        )
      );
      setDraftBody(
        applyPlaceholders(
          template.body,
          firstContact.name,
          firstContact.company
        )
      );
    } else {
      setSelectedContactId("custom");
      setRecipientName("");
      setRecipientCompany("");
      setRecipientEmail("");
      setDraftSubject(template.subject);
      setDraftBody(template.body);
    }
  };

  const handleContactSelect = (contactId: string) => {
    setSelectedContactId(contactId);
    setComposerError("");
    if (!composerTemplate) return;

    if (contactId === "custom") {
      setRecipientName("");
      setRecipientCompany("");
      setRecipientEmail("");
      setDraftSubject(composerTemplate.subject);
      setDraftBody(composerTemplate.body);
      return;
    }

    const found = availableContacts.find((c) => c.id === contactId);
    if (found) {
      setRecipientName(found.name);
      setRecipientCompany(found.company);
      setRecipientEmail(found.email);
      setDraftSubject(
        applyPlaceholders(composerTemplate.subject, found.name, found.company)
      );
      setDraftBody(
        applyPlaceholders(composerTemplate.body, found.name, found.company)
      );
    }
  };

  const appendComposerFormatting = (snippet: string) => {
    const separator =
      draftBody.endsWith("\n") || draftBody.length === 0 ? "" : "\n";
    setDraftBody(`${draftBody}${separator}${snippet}`);
  };

  const validateComposer = (): boolean => {
    if (
      !recipientName.trim() ||
      !recipientEmail.trim() ||
      !draftSubject.trim() ||
      !draftBody.trim()
    ) {
      setComposerError(
        "Please fill in Recipient Name, Email Address, Subject Line, and Email Body."
      );
      return false;
    }
    return true;
  };

  const handleSaveDraftToPending = () => {
    if (!validateComposer()) return;
    onSaveToPendingCheck({
      name: recipientName.trim(),
      email: recipientEmail.trim(),
      company: recipientCompany.trim() || "Custom Recipient",
      context: composerTemplate ? composerTemplate.tag : "From Saved Library",
      category: "Retail & Stores",
      subject: draftSubject.trim(),
      body: draftBody.trim(),
    });
    setComposerTemplate(null);
  };

  const handleSendManuallyClick = () => {
    if (!validateComposer()) return;
    onSendManually({
      recipient: recipientName.trim(),
      email: recipientEmail.trim(),
      company: recipientCompany.trim() || "Custom Recipient",
      subject: draftSubject.trim(),
      body: draftBody.trim(),
    });
    setComposerTemplate(null);
  };

  return (
    <div className="space-y-5">
      {/* Dark Midnight Purple Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">
              Saved Email Library
            </h2>
            <p className="mt-1 text-sm text-purple-200/80">
              Reusable checked emails saved by the team. Copy or add them into
              your next campaign.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-900/30 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>New Saved Email</span>
          </button>
        </div>
      </div>

      {/* Toolbar: Search, Tag Filter & Show Selector */}
      <div className="space-y-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search title, subject, or message..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-2 pl-9 pr-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Grid / List View Switcher (Default: Grid) */}
            <div className="inline-flex rounded-xl border border-purple-200 bg-[#FAF8FF] p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid view"
                aria-label="Grid view"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#14092A]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="List view"
                aria-label="List view"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "list"
                    ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#14092A]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14092A]">
              <span>Show:</span>
              <select
                value={showLimit}
                onChange={(e) => {
                  setShowLimit(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-purple-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                {SHOW_OPTIONS.map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Tag Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {tagFilters.map((tag) => {
            const isActive = tagFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setTagFilter(tag);
                  setCurrentPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm shadow-purple-600/20"
                    : "border border-purple-200 bg-white text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Template Grid / List */}
      {visibleEmails.length === 0 ? (
        <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-[#14092A]">
            No matching saved emails found.
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Try adjusting your search or filter, or click &ldquo;+ New Saved
            Email&rdquo;.
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleEmails.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm transition-all hover:border-purple-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-purple-100 bg-purple-50/70 px-5 py-3.5">
                    <div>
                      <h3 className="text-sm font-bold text-[#14092A]">
                        {item.title}
                      </h3>
                      <span className="mt-1 inline-block rounded-full border border-purple-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                        {item.tag}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                        {item.createdAt}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Edit template"
                        aria-label={`Edit ${item.title}`}
                        className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-white hover:text-[#6D28D9]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-semibold text-[#475569]">
                      Subject:{" "}
                      <span className="font-medium text-[#14092A]">
                        {item.subject}
                      </span>
                    </p>

                    <div className="mt-3 rounded-xl border border-purple-100/80 bg-[#FAF8FF] p-3.5">
                      <p className="line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-[#475569]">
                        {item.body}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-purple-100/70 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#14092A] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#6D28D9]" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openCampaignComposer(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Use in Campaign</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleEmails.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm transition-all hover:border-purple-300 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#14092A]">
                      {item.title}
                    </h3>
                    <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                      {item.tag}
                    </span>
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                      {item.createdAt}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#475569]">
                    <span className="font-semibold text-[#14092A]">
                      Subject:
                    </span>{" "}
                    {item.subject}
                  </p>
                  <p className="truncate text-xs text-[#475569]">{item.body}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    title="Edit template"
                    aria-label={`Edit ${item.title}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-[#6D28D9] hover:bg-purple-50 hover:text-[#6D28D9]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#14092A] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#6D28D9]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openCampaignComposer(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-opacity hover:opacity-95"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Use in Campaign</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Numbered Pagination Footer */}
      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        totalItems={totalItems}
        itemLabel="templates"
        onPageChange={(page) => setCurrentPage(page)}
      />

      {/* Full-View Fixed Campaign Draft Composer Modal ("Use in Campaign") */}
      {composerTemplate &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-composer-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8"
          >
            <div
              aria-hidden="true"
              onClick={() => setComposerTemplate(null)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            />
            <div className="relative z-10 flex h-[84vh] max-h-[760px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
              {/* Dark Midnight Purple Modal Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0 rounded-full border border-purple-400/30 bg-purple-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-200">
                    Campaign Draft Composer
                  </span>
                  <h3
                    id="campaign-composer-title"
                    className="truncate text-sm font-bold text-white"
                  >
                    {composerTemplate.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerTemplate(null)}
                  aria-label="Close composer modal"
                  className="rounded-lg p-1.5 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex min-h-0 flex-1 flex-col gap-3.5 p-5 sm:p-6">
                {composerError && (
                  <div
                    role="alert"
                    className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                  >
                    {composerError}
                  </div>
                )}

                {/* Quick Pick + Recipient Fields */}
                <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <label
                      htmlFor="composer-recipient-select"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Quick Pick Recipient
                    </label>
                    <select
                      id="composer-recipient-select"
                      value={selectedContactId}
                      onChange={(e) => handleContactSelect(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs font-medium text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    >
                      {availableContacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — {c.company}
                        </option>
                      ))}
                      <option value="custom">Custom Recipient</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="composer-name"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Recipient Name
                    </label>
                    <input
                      id="composer-name"
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Marco Reyes"
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="composer-company"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Company
                    </label>
                    <input
                      id="composer-company"
                      type="text"
                      value={recipientCompany}
                      onChange={(e) => setRecipientCompany(e.target.value)}
                      placeholder="Reyes Hardware"
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="composer-email"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Email Address
                    </label>
                    <input
                      id="composer-email"
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="marco@reyeshardware.ph"
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                </div>

                {/* Subject Line */}
                <div className="shrink-0">
                  <label
                    htmlFor="composer-subject"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    Subject Line
                  </label>
                  <input
                    id="composer-subject"
                    type="text"
                    value={draftSubject}
                    onChange={(e) => setDraftSubject(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3.5 py-2 text-sm font-semibold text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                {/* Email Body (stretches cleanly to fill fixed height) */}
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="composer-body"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Email Body
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          appendComposerFormatting("**important text**")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-purple-200 hover:bg-purple-50 hover:text-[#14092A]"
                      >
                        <Bold className="h-3 w-3" />
                        <span>Bold</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => appendComposerFormatting("- Key point")}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-purple-200 hover:bg-purple-50 hover:text-[#14092A]"
                      >
                        <List className="h-3 w-3" />
                        <span>Bullet List</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          appendComposerFormatting("https://fsudolab.com")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-purple-200 hover:bg-purple-50 hover:text-[#14092A]"
                      >
                        <Link2 className="h-3 w-3" />
                        <span>Insert Link</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    id="composer-body"
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    className="mt-1.5 min-h-0 w-full flex-1 resize-none rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] p-3.5 text-sm leading-relaxed text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                {/* Modal Footer Buttons */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-purple-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setComposerTemplate(null)}
                    className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-slate-50 hover:text-[#14092A]"
                  >
                    Cancel
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveDraftToPending}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Save to Pending Check</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSendManuallyClick}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/25 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Send Manually Now</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Create / Edit Saved Email Modal (Full-View Fixed Layout) */}
      {isTemplateModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-saved-email-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8"
          >
            <div
              aria-hidden="true"
              onClick={() => setIsTemplateModalOpen(false)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            />
            <div className="relative z-10 flex h-[84vh] max-h-[760px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white sm:px-6">
                <h3
                  id="new-saved-email-title"
                  className="text-sm font-bold text-white"
                >
                  {editingTemplateId ? "Edit Saved Email" : "New Saved Email"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsTemplateModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={handleTemplateSubmit}
                className="flex min-h-0 flex-1 flex-col gap-3.5 p-5 sm:p-6"
              >
                <div className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-tpl-title"
                      className="block text-xs font-semibold text-[#14092A]"
                    >
                      Template Title
                    </label>
                    <input
                      id="new-tpl-title"
                      type="text"
                      required
                      value={templateTitle}
                      onChange={(e) => setTemplateTitle(e.target.value)}
                      placeholder="e.g., E-Commerce Website Proposal"
                      className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-tpl-tag"
                      className="block text-xs font-semibold text-[#14092A]"
                    >
                      Category
                    </label>
                    <select
                      id="new-tpl-tag"
                      value={templateTag}
                      onChange={(e) => setTemplateTag(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    >
                      <option value="Website & System Offer">
                        Website &amp; System Offer
                      </option>
                      <option value="Follow-Up">Follow-Up</option>
                      <option value="Partnership">Partnership</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>
                </div>

                {templateTag === "Others" && (
                  <div className="shrink-0">
                    <label
                      htmlFor="new-tpl-custom-tag"
                      className="block text-xs font-semibold text-[#14092A]"
                    >
                      Custom Category
                    </label>
                    <input
                      id="new-tpl-custom-tag"
                      type="text"
                      required
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      placeholder="Type custom category (e.g., Event Invite, Promo)"
                      className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                )}

                <div className="shrink-0">
                  <label
                    htmlFor="new-tpl-subject"
                    className="block text-xs font-semibold text-[#14092A]"
                  >
                    Subject Line
                  </label>
                  <input
                    id="new-tpl-subject"
                    type="text"
                    required
                    value={templateSubject}
                    onChange={(e) => setTemplateSubject(e.target.value)}
                    placeholder="Custom Website & Ordering System for [Company]"
                    className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3.5 py-2 text-sm font-semibold text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="new-tpl-body"
                      className="block text-xs font-semibold text-[#14092A]"
                    >
                      Email Body
                    </label>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => appendTemplateSnippet("[Name]", true)}
                        className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                      >
                        + [Name]
                      </button>
                      <button
                        type="button"
                        onClick={() => appendTemplateSnippet("[Company]", true)}
                        className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
                      >
                        + [Company]
                      </button>
                      <span className="mx-0.5 h-3.5 w-px bg-purple-200" />
                      <button
                        type="button"
                        onClick={() =>
                          appendTemplateSnippet("**important text**")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:border-purple-200 hover:bg-purple-50 hover:text-[#14092A]"
                      >
                        <Bold className="h-3 w-3" />
                        <span>Bold</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => appendTemplateSnippet("- Key point")}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:border-purple-200 hover:bg-purple-50 hover:text-[#14092A]"
                      >
                        <List className="h-3 w-3" />
                        <span>Bullet List</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          appendTemplateSnippet("https://fsudolab.com")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:border-purple-200 hover:bg-purple-50 hover:text-[#14092A]"
                      >
                        <Link2 className="h-3 w-3" />
                        <span>Insert Link</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    id="new-tpl-body"
                    required
                    value={templateBody}
                    onChange={(e) => setTemplateBody(e.target.value)}
                    placeholder="Hi [Name], we'd love to help [Company]..."
                    className="mt-1.5 min-h-0 w-full flex-1 resize-none rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] p-3.5 text-sm leading-relaxed text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                <div className="flex shrink-0 justify-end gap-2 border-t border-purple-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(false)}
                    className="rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 hover:from-[#4C12C7] hover:to-[#891EEB]"
                  >
                    {editingTemplateId ? "Save Changes" : "Save to Library"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
