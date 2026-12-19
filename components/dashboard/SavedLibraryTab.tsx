"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { EditDraftModal } from "./EditDraftModal";
import { PaginationFooter } from "./PaginationFooter";
import {
  SavedDraftBodyEditor,
  type SavedDraftBodyEditorHandle,
} from "./SavedDraftBodyEditor";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import {
  type ContactRow,
  type DraftItem,
  type SavedEmailLeadSource,
  type SavedEmailItem,
  type SavedEmailTag,
} from "./types";

interface SavedLibraryTabProps {
  savedEmails: SavedEmailItem[];
  savedEmailsLoading: boolean;
  categories: string[];
  contacts: ContactRow[];
  attachmentsAvailable?: boolean;
  onSaveToPendingCheck: (
    draft: Omit<DraftItem, "id">,
    attachments?: File[]
  ) => boolean | Promise<boolean>;
  onSendManually: (payload: {
    recipient: string;
    email: string;
    company: string;
    subject: string;
    body: string;
  }) => void;
  onAddSavedEmail: (
    item: Omit<SavedEmailItem, "id" | "createdAt">
  ) => void | Promise<void>;
  onUpdateSavedEmail: (
    id: string,
    updates: Omit<SavedEmailItem, "id" | "createdAt">
  ) => void | Promise<void>;
  onDeleteSavedEmail: (id: string) => void | Promise<void>;
}

type TagFilter = "All" | SavedEmailTag;
type TemplateSaveStatus = "saved" | "unsaved" | "saving" | "error";

const PRESET_CATEGORIES = [
  "Website & System Offer",
  "Follow-Up",
  "Partnership",
] as const;

const LEAD_SOURCE_OPTIONS: OwnerSelectOption<SavedEmailLeadSource>[] = [
  { value: "exa_search", label: "Lead Discovery · Exa Search" },
  { value: "manual", label: "Manual" },
];

function getLeadSourceLabel(source: SavedEmailLeadSource) {
  return source === "exa_search" ? "Lead Discovery · Exa Search" : "Manual";
}

const SHOW_OPTIONS: OwnerSelectOption<number>[] = [4, 8, 12].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

function applyPlaceholders(
  text: string,
  name: string,
  company: string,
  email: string
): string {
  const safeName = name.trim() || "[Name]";
  const safeCompany = company.trim() || "[Company]";
  const safeEmail = email.trim() || "[Email]";
  return text
    .replaceAll("[Name]", safeName)
    .replaceAll("[Company]", safeCompany)
    .replaceAll("[Email]", safeEmail);
}

function makeCampaignDraft(
  template: SavedEmailItem,
  contact?: ContactRow
): DraftItem {
  const name = contact?.name ?? "";
  const company = contact?.company ?? "";
  const email = contact?.email ?? "";

  return {
    id: `saved-template-${template.id}`,
    name,
    email,
    company,
    context: template.tag,
    category: "Retail & Stores",
    subject: applyPlaceholders(template.subject, name, company, email),
    body: applyPlaceholders(template.body, name, company, email),
    bodyHtml: template.bodyHtml
      ? applyPlaceholders(template.bodyHtml, name, company, email)
      : undefined,
  };
}

export function SavedLibraryTab({
  savedEmails,
  savedEmailsLoading,
  categories,
  contacts,
  attachmentsAvailable = true,
  onSaveToPendingCheck,
  onSendManually,
  onAddSavedEmail,
  onUpdateSavedEmail,
  onDeleteSavedEmail,
}: SavedLibraryTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [tagFilter, setTagFilter] = useState<TagFilter>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showLimit, setShowLimit] = useState<number>(4);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Create / Edit Saved Draft Modal state
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null
  );
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateTag, setTemplateTag] = useState<string>(
    "Website & System Offer"
  );
  const [templateLeadSource, setTemplateLeadSource] =
    useState<SavedEmailLeadSource>("manual");
  const [customCategory, setCustomCategory] = useState("");
  const [templateSubject, setTemplateSubject] = useState("");
  const [templateBody, setTemplateBody] = useState("");
  const [templateBodyHtml, setTemplateBodyHtml] = useState("");
  const [templateSaveStatus, setTemplateSaveStatus] =
    useState<TemplateSaveStatus>("saved");
  const [templateSaveError, setTemplateSaveError] = useState<string | null>(null);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const templateBodyEditorRef = useRef<SavedDraftBodyEditorHandle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedEmailItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeletingSavedEmail, setIsDeletingSavedEmail] = useState(false);

  // Campaign Draft Composer Modal ("Use in Campaign") state
  const [composerTemplate, setComposerTemplate] =
    useState<SavedEmailItem | null>(null);

  const availableContacts = contacts;

  const tagFilters = useMemo(() => {
    const customTags = Array.from(
      new Set(
        savedEmails
          .map((item) => item.tag)
          .filter(
            (tag) =>
            !categories.includes(tag)
          )
      )
    );
    return ["All", ...PRESET_CATEGORIES, ...customTags] as TagFilter[];
  }, [categories, savedEmails]);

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
      setCopyError(null);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 2000);
    } catch (error) {
      setCopiedId(null);
      setCopyError(
        error instanceof Error
          ? `Could not copy the subject and message: ${error.message}`
          : "Could not copy the subject and message."
      );
    }
  };

  const openCreateModal = () => {
    setEditingTemplateId(null);
    setTemplateSaveStatus("unsaved");
    setTemplateSaveError(null);
    setTemplateTitle("");
    setTemplateTag("Website & System Offer");
    setTemplateLeadSource("manual");
    setCustomCategory("");
    setTemplateSubject("");
    setTemplateBody("");
    setTemplateBodyHtml("");
    setIsTemplateModalOpen(true);
  };

  const openEditModal = (item: SavedEmailItem) => {
    setEditingTemplateId(item.id);
    setTemplateSaveStatus("saved");
    setTemplateSaveError(null);
    setTemplateTitle(item.title);
    setTemplateLeadSource(item.leadSource);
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
    setTemplateBodyHtml(item.bodyHtml ?? "");
    setIsTemplateModalOpen(true);
  };

  const markTemplateDirty = () => {
    setTemplateSaveStatus("unsaved");
    setTemplateSaveError(null);
  };

  const handleTemplateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const bodyContent = templateBodyEditorRef.current?.getBody() ?? {
      body: templateBody,
      bodyHtml: templateBodyHtml,
    };
    if (
      !templateTitle.trim() ||
      !templateSubject.trim() ||
      !bodyContent.body.trim()
    ) {
      setTemplateSaveStatus("unsaved");
      setTemplateSaveError(
        "Fill in a title, subject, and email body before saving."
      );
      return;
    }

    const resolvedTag: SavedEmailTag =
      templateTag === "Others"
        ? customCategory.trim() || "Others"
        : templateTag;

    const payload = {
      title: templateTitle.trim(),
      tag: resolvedTag,
      leadSource: templateLeadSource,
      subject: templateSubject.trim(),
      body: bodyContent.body.trim(),
      bodyHtml: bodyContent.bodyHtml,
    };

    setTemplateSaveStatus("saving");
    setTemplateSaveError(null);
    setIsSavingTemplate(true);
    try {
      if (editingTemplateId) {
        await onUpdateSavedEmail(editingTemplateId, payload);
        setTemplateSaveStatus("saved");
      } else {
        await onAddSavedEmail(payload);
        setTemplateSaveStatus("saved");
        setCurrentPage(1);
        setIsTemplateModalOpen(false);
      }
    } catch (saveError) {
      setTemplateSaveStatus("error");
      setTemplateSaveError(
        saveError instanceof Error ? saveError.message : "Could not save this saved draft."
      );
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleDeleteSavedEmail = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    setIsDeletingSavedEmail(true);
    try {
      await onDeleteSavedEmail(deleteTarget.id);
      setDeleteTarget(null);
    } catch (deleteSaveError) {
      setDeleteError(
        deleteSaveError instanceof Error
          ? deleteSaveError.message
          : "Could not remove this saved draft."
      );
    } finally {
      setIsDeletingSavedEmail(false);
    }
  };

  const openCampaignComposer = (template: SavedEmailItem) => {
    setComposerTemplate(template);
  };

  const handleCampaignSaveToPending = async (
    updates: Partial<DraftItem>,
    attachments: File[] = []
  ) => {
    if (!composerTemplate) return;
    const saved = await onSaveToPendingCheck({
      name: updates.name ?? "",
      email: updates.email ?? "",
      company: updates.company || "Custom Recipient",
      context: composerTemplate.tag,
      category: "Retail & Stores",
      subject: updates.subject ?? composerTemplate.subject,
      body: updates.body ?? composerTemplate.body,
      bodyHtml: updates.bodyHtml,
      attachments: updates.attachments,
    }, attachments);
    if (!saved) {
      throw new Error("Could not save this draft and its attachments to Pending Check.");
    }
    setComposerTemplate(null);
  };

  const handleCampaignSendManually = async (updates: Partial<DraftItem>) => {
    await onSendManually({
      recipient: updates.name ?? "",
      email: updates.email ?? "",
      company: updates.company || "Custom Recipient",
      subject: updates.subject ?? "",
      body: updates.body ?? "",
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
              Saved Drafts
            </h2>
            <p className="mt-1 text-sm text-purple-200/80">
              Reusable drafts saved by the team. Copy or add them into
              your next campaign.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-900/30 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>New Saved Draft</span>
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

            <OwnerSelect
              value={showLimit}
              options={SHOW_OPTIONS}
              onChange={(value) => {
                setShowLimit(value);
                setCurrentPage(1);
              }}
              ariaLabel={`Show ${showLimit} saved drafts`}
              containerClassName="w-[132px]"
            />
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
                aria-pressed={isActive}
                onClick={() => {
                  setTagFilter(tag);
                  setCurrentPage(1);
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                    : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {copyError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {copyError}
        </p>
      )}

      {/* Template Grid / List */}
      {savedEmailsLoading ? (
        <div role="status" className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center text-sm font-medium text-[#64748B] shadow-sm">
          Loading saved drafts…
        </div>
      ) : visibleEmails.length === 0 ? (
        <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-[#14092A]">
            No matching saved drafts found.
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Try adjusting your search or filter, or click &ldquo;+ New Saved
            Draft&rdquo;.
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
                    <div className="min-w-0 flex-1">
                      <h3
                        title={item.title}
                        className="line-clamp-2 min-h-10 break-words text-sm font-bold leading-5 text-[#14092A]"
                      >
                        {item.title}
                      </h3>
                      <span className="mt-1 inline-block rounded-full border border-purple-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                        {item.tag}
                      </span>
                      <span className="ml-1 mt-1 inline-block rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {getLeadSourceLabel(item.leadSource)}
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
                    <p className="line-clamp-2 break-words text-xs font-semibold text-[#475569]">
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
                    title="Copies the subject and message body, not the recipient's address"
                    aria-label={`Copy the subject and message for ${item.title}`}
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
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(item);
                    }}
                    aria-label={`Remove ${item.title} from Saved Drafts`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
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
                    <h3
                      title={item.title}
                      className="line-clamp-2 min-w-0 break-words text-sm font-bold leading-5 text-[#14092A]"
                    >
                      {item.title}
                    </h3>
                    <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                      {item.tag}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {getLeadSourceLabel(item.leadSource)}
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
                    title="Copies the subject and message body, not the recipient's address"
                    aria-label={`Copy the subject and message for ${item.title}`}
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
                        <span>Copy Email</span>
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
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(item);
                    }}
                    aria-label={`Remove ${item.title} from Saved Drafts`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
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

      {composerTemplate && (
        <EditDraftModal
          key={composerTemplate.id}
          mode="campaign"
          draft={makeCampaignDraft(composerTemplate, availableContacts[0])}
          campaignContacts={availableContacts}
          campaignTemplate={composerTemplate}
          attachmentsAvailable={attachmentsAvailable}
          savedEmails={savedEmails}
          onSaveAndClose={() => setComposerTemplate(null)}
          onSaveAndApprove={handleCampaignSaveToPending}
          onSendManually={handleCampaignSendManually}
          onReject={() => setComposerTemplate(null)}
        />
      )}

      {deleteTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div
              aria-hidden="true"
              onClick={() => {
                if (!isDeletingSavedEmail) setDeleteTarget(null);
              }}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            />
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="remove-saved-draft-title"
              aria-describedby="remove-saved-draft-description"
              className="owner-portal-dialog relative z-10 w-full max-w-sm rounded-2xl border border-purple-200 bg-white p-5 shadow-2xl sm:p-6"
            >
              <h3
                id="remove-saved-draft-title"
                className="text-base font-bold text-[#14092A]"
              >
                Remove saved draft?
              </h3>
              <p
                id="remove-saved-draft-description"
                className="mt-2 text-sm leading-6 text-[#475569]"
              >
                This removes the saved copy from your library. Any existing
                drafts in Pending Check or Queue will not be affected.
              </p>
              {deleteError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {deleteError}
                </p>
              )}
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={isDeletingSavedEmail}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#475569] hover:bg-purple-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingSavedEmail}
                  onClick={() => void handleDeleteSavedEmail()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {isDeletingSavedEmail ? "Removing…" : "Remove from Library"}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Create / Edit Saved Draft Modal (Full-View Fixed Layout) */}
      {isTemplateModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-saved-draft-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8"
          >
            <div
              aria-hidden="true"
              onClick={() => setIsTemplateModalOpen(false)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            />
            <div className="owner-portal-dialog relative z-10 flex h-[84vh] max-h-[760px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <h3
                    id="new-saved-draft-title"
                    className="shrink-0 text-sm font-bold text-white"
                  >
                    {editingTemplateId ? "Edit Saved Draft" : "New Saved Draft"}
                  </h3>
                  {templateTitle.trim() && (
                    <span
                      title={templateTitle}
                      className="hidden max-w-64 truncate rounded-full bg-purple-500/25 px-2.5 py-0.5 text-[11px] font-medium text-purple-200 sm:inline-block"
                    >
                      {templateTitle}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    role="status"
                    aria-live="polite"
                    className={`max-w-[120px] truncate text-[9px] sm:max-w-none sm:text-[10px] ${
                      templateSaveStatus === "error"
                        ? "text-rose-200"
                        : "text-purple-200"
                    }`}
                  >
                    {templateSaveStatus === "saving"
                      ? "Saving…"
                      : templateSaveStatus === "saved"
                        ? "All changes saved"
                        : templateSaveStatus === "error"
                          ? "Save failed"
                          : "Unsaved changes"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(false)}
                    aria-label="Close modal"
                    className="rounded-lg p-1.5 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleTemplateSubmit}
                className="flex min-h-0 flex-1 flex-col gap-3.5 p-5 sm:p-6"
              >
                {templateSaveError && (
                  <p
                    role="alert"
                    className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {templateSaveError}
                  </p>
                )}
                <div className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-tpl-title"
                      className="block text-xs font-semibold text-[#14092A]"
                    >
                      Saved Draft Title
                    </label>
                    <input
                      id="new-tpl-title"
                      type="text"
                      required
                      maxLength={80}
                      value={templateTitle}
                      onChange={(e) => {
                        setTemplateTitle(e.target.value);
                        markTemplateDirty();
                      }}
                      placeholder="e.g., Clinic Follow-up"
                      className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Keep this short; lead source is saved separately.
                    </p>
                  </div>

                  <div>
                    <p
                      className="block text-xs font-semibold text-[#14092A]"
                    >
                      Category
                    </p>
                    <OwnerSelect
                      value={templateTag}
                    options={[
                      ...categories.map((category) => ({
                        value: category,
                        label: category,
                      })),
                      { value: "Others", label: "Others" },
                    ]}
                    onChange={(value) => {
                      setTemplateTag(value);
                      markTemplateDirty();
                      }}
                    ariaLabel="Category"
                    containerClassName="mt-1.5 w-full"
                    portalOptions
                    />
                  </div>
                  <div>
                    <p
                    className="block text-xs font-semibold text-[#14092A]"
                    >
                    Lead Source
                    </p>
                    <OwnerSelect
                    value={templateLeadSource}
                    options={LEAD_SOURCE_OPTIONS}
                    onChange={(value) => {
                      setTemplateLeadSource(value);
                      markTemplateDirty();
                    }}
                    ariaLabel="Lead Source"
                    containerClassName="mt-1.5 w-full"
                    portalOptions
                    />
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
                      onChange={(e) => {
                        setCustomCategory(e.target.value);
                        markTemplateDirty();
                      }}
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
                    onChange={(e) => {
                      setTemplateSubject(e.target.value);
                      markTemplateDirty();
                    }}
                    placeholder="Custom Website & Ordering System for [Company]"
                    className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3.5 py-2 text-sm font-semibold text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                <div className="flex min-h-0 flex-1 flex-col">
                  <p
                    id="saved-draft-email-body-label"
                    className="mb-1.5 block shrink-0 text-xs font-semibold text-[#14092A]"
                  >
                    Email Body
                  </p>
                  <SavedDraftBodyEditor
                    key={editingTemplateId ?? "new-saved-draft"}
                    ref={templateBodyEditorRef}
                    body={templateBody}
                    bodyHtml={templateBodyHtml}
                    resetKey={editingTemplateId ?? "new-saved-draft"}
                    subject={templateSubject}
                    category={
                      templateTag === "Others"
                        ? customCategory
                        : templateTag
                    }
                    onSubjectChange={(subject) => {
                      setTemplateSubject(subject);
                      markTemplateDirty();
                    }}
                    onDirty={markTemplateDirty}
                  />
                </div>

                <div className="flex shrink-0 justify-end gap-2 border-t border-purple-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(false)}
                    disabled={isSavingTemplate}
                    className="rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-purple-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingTemplate}
                    className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 hover:from-[#4C12C7] hover:to-[#891EEB]"
                  >
                    {isSavingTemplate
                      ? "Saving…"
                      : editingTemplateId
                        ? "Save Changes"
                        : "Save to Library"}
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
