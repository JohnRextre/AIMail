"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import {
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ContactListViewerModal } from "./ContactListViewerModal";
import { PaginationFooter } from "./PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import { HOUR_VALUES, MINUTE_VALUES, TimeWheelColumn } from "./TimeWheelColumn";
import {
  getTimeParts,
  toDisplayTime,
  toTimeInputValue,
  type TimeParts,
} from "./timeUtils";
import type {
  AISettings,
  ContactRow,
  FilteredContactRow,
  SavedContactList,
} from "./types";

interface CampaignSetupTabProps {
  contacts: ContactRow[];
  filteredContacts: FilteredContactRow[];
  activeListName: string | null;
  savedContactLists: SavedContactList[];
  onLoadSampleContacts: (fileName?: string) => void;
  onLoadSavedList: (list: SavedContactList) => void;
  onSaveContactList: (name: string) => void;
  onDeleteSavedList: (id: string) => void;
  onUpdateContact: (id: string, updates: Partial<ContactRow>) => void;
  onRemoveContact: (id: string, reason: FilteredContactRow["reason"]) => void;
  onRestoreFilteredContact: (id: string) => void;
  onDeleteFilteredContact: (id: string) => void;
  settings: AISettings;
  onUpdateSettings: (next: AISettings) => void;
  onSaveAndGenerate: () => void;
  onGenerateExtra: () => void;
}

const SAVED_LISTS_SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 8, 10, 20].map(
  (count) => ({
    value: count,
    label: `Show ${count}`,
  })
);

const CAMPAIGN_GOAL_OPTIONS: OwnerSelectOption<string>[] = [
  { value: "Website & Web System Offer", label: "Website & Web System Offer" },
  { value: "Follow-Up", label: "Follow-Up" },
  { value: "Partnership", label: "Partnership" },
];

const TONE_OPTIONS: OwnerSelectOption<string>[] = [
  { value: "Friendly & Professional", label: "Friendly & Professional" },
  { value: "Direct & Short", label: "Direct & Short" },
  { value: "Warm & Helpful", label: "Warm & Helpful" },
];

export function CampaignSetupTab({
  contacts,
  filteredContacts,
  activeListName,
  savedContactLists,
  onLoadSampleContacts,
  onLoadSavedList,
  onSaveContactList,
  onDeleteSavedList,
  onUpdateContact,
  onRemoveContact,
  onRestoreFilteredContact,
  onDeleteFilteredContact,
  settings,
  onUpdateSettings,
  onSaveAndGenerate,
  onGenerateExtra,
}: CampaignSetupTabProps) {
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [fullListModalOpen, setFullListModalOpen] = useState(false);
  const [savedListsModalOpen, setSavedListsModalOpen] = useState(false);
  const [openSendingTimeIndex, setOpenSendingTimeIndex] = useState<number | null>(
    null
  );
  const [sendingTimePickerPlacement, setSendingTimePickerPlacement] = useState<
    "above" | "below"
  >("below");
  const [sendingTimePickerMaxHeight, setSendingTimePickerMaxHeight] = useState(0);
  const [sendingTimeError, setSendingTimeError] = useState("");
  const [previewSavedList, setPreviewSavedList] =
    useState<SavedContactList | null>(null);

  // Saved Lists Modal search & pagination (default 5 so cards fit with no scroll)
  const [savedSearchQuery, setSavedSearchQuery] = useState("");
  const [savedShowLimit, setSavedShowLimit] = useState<number>(5);
  const [savedPage, setSavedPage] = useState<number>(1);

  const displayFileName = activeListName ?? uploadedFileName;
  const sendingTimeValues = settings.sendingTimes
    .split(",")
    .map((time) => time.trim());

  useEffect(() => {
    if (openSendingTimeIndex === null) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target;
      const row =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-sending-time-picker]")
          : null;
      if (row?.dataset.sendingTimePicker !== String(openSendingTimeIndex)) {
        setOpenSendingTimeIndex(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenSendingTimeIndex(null);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openSendingTimeIndex]);

  const duplicatesCount = filteredContacts.filter(
    (c) => c.reason === "Duplicate Email"
  ).length;
  const unsubscribedCount = filteredContacts.filter(
    (c) => c.reason === "Unsubscribed"
  ).length;

  const previewContacts = contacts.slice(0, 3);

  const handleUpdateSendingTime = (index: number, time: string) => {
    const nextTimes = [...sendingTimeValues];
    nextTimes[index] = time;
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
  };

  const isSendingTimeTaken = (index: number, time: string) => {
    const normalizedTime = toTimeInputValue(time);
    return Boolean(normalizedTime) && sendingTimeValues.some(
      (currentTime, currentIndex) =>
        currentIndex !== index &&
        toTimeInputValue(currentTime) === normalizedTime
    );
  };

  const handleSelectSendingTime = (index: number, parts: TimeParts) => {
    const selectedTime = `${parts.hour}:${parts.minute} ${parts.period}`;
    if (isSendingTimeTaken(index, selectedTime)) {
      setSendingTimeError("Each daily sending time must be different.");
      return false;
    }

    const nextTimes = [...sendingTimeValues];
    nextTimes[index] = selectedTime;
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
    return true;
  };

  const handleBlurSendingTime = (index: number) => {
    const time = sendingTimeValues[index];
    const validTime = toTimeInputValue(time);
    if (!validTime) {
      if (time) setSendingTimeError("Enter a valid time or choose one from the picker.");
      return;
    }
    if (isSendingTimeTaken(index, validTime)) {
      setSendingTimeError("Each daily sending time must be different.");
      return;
    }

    const nextTimes = [...sendingTimeValues];
    nextTimes[index] = toDisplayTime(validTime);
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
  };

  const handleOpenSendingTimePicker = (
    index: number,
    button: HTMLButtonElement
  ) => {
    const buttonRect = button.getBoundingClientRect();
    const margin = 8;

    if (window.matchMedia("(min-width: 640px)").matches) {
      const spaceAbove = Math.max(0, buttonRect.top - margin);
      const spaceBelow = Math.max(
        0,
        window.innerHeight - buttonRect.bottom - margin
      );
      const placement =
        spaceBelow >= 350 ||
        (spaceAbove < 350 && spaceBelow >= spaceAbove)
          ? "below"
          : "above";

      setSendingTimePickerPlacement(placement);
      setSendingTimePickerMaxHeight(
        placement === "below" ? spaceBelow : spaceAbove
      );
    } else {
      setSendingTimePickerPlacement("below");
      setSendingTimePickerMaxHeight(
        Math.max(0, window.innerHeight - 76 - margin)
      );
    }

    setOpenSendingTimeIndex(index);
  };

  const handleAddSendingTime = () => {
    const nextTimes = sendingTimeValues.filter(Boolean);
    nextTimes.push("");
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setSendingTimeError("");
  };

  const handleRemoveSendingTime = (index: number) => {
    const nextTimes = sendingTimeValues.filter((_, timeIndex) => timeIndex !== index);
    if (nextTimes.length === 0) nextTimes.push("");
    onUpdateSettings({ ...settings, sendingTimes: nextTimes.join(", ") });
    setOpenSendingTimeIndex(null);
    setSendingTimeError("");
  };

  const searchedSavedLists = useMemo(() => {
    const q = savedSearchQuery.trim().toLowerCase();
    if (!q) return savedContactLists;
    return savedContactLists.filter(
      (list) =>
        list.name.toLowerCase().includes(q) ||
        list.contacts.some(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.company.toLowerCase().includes(q)
        )
    );
  }, [savedContactLists, savedSearchQuery]);

  const savedTotalItems = searchedSavedLists.length;
  const savedTotalPages = Math.max(1, Math.ceil(savedTotalItems / savedShowLimit));
  const savedSafePage = Math.min(savedPage, savedTotalPages);
  const savedStartIndex = (savedSafePage - 1) * savedShowLimit;
  const visibleSavedLists = searchedSavedLists.slice(
    savedStartIndex,
    savedStartIndex + savedShowLimit
  );
  const savedStartItem = savedTotalItems === 0 ? 0 : savedStartIndex + 1;
  const savedEndItem = Math.min(
    savedStartIndex + visibleSavedLists.length,
    savedTotalItems
  );

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFileName(file.name);
      onLoadSampleContacts(file.name);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Left Card — Upload & Clean Contact List */}
      <div className="overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm">
        <div className="flex items-start justify-between gap-3 border-b border-purple-100 bg-purple-50/70 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-[#14092A]">
              Upload &amp; Clean Contact List
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Columns: Name, Email, Company, Context
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
            <FileSpreadsheet className="h-4 w-4" />
          </span>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Saved Contact Lists Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#475569]">
                Saved Lists:
              </span>
              {savedContactLists.slice(0, 2).map((list) => {
                const isActive = displayFileName === list.name;
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => {
                      setUploadedFileName(list.name);
                      onLoadSavedList(list);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      isActive
                        ? "bg-[#6D28D9] text-white"
                        : "border border-purple-200 bg-white text-[#14092A] hover:border-[#6D28D9] hover:bg-purple-50"
                    }`}
                  >
                    {list.name} ({list.contacts.length} contacts)
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setSavedSearchQuery("");
                setSavedPage(1);
                setSavedListsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Saved Lists ({savedContactLists.length})</span>
            </button>
          </div>

          {/* Drag-and-drop style upload box */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-[#FAF8FF] px-4 py-5 text-center transition-colors hover:border-[#6D28D9] hover:bg-purple-50/40">
            <Upload className="h-6 w-6 text-[#6D28D9]" />
            <p className="mt-2 text-sm font-semibold text-[#14092A]">
              {displayFileName
                ? `Loaded: ${displayFileName}`
                : "Drop your CSV or Excel file here"}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Click to browse (.csv, .xlsx)
            </p>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setUploadedFileName("fsudolab_leads_sample.csv");
                onLoadSampleContacts("fsudolab_leads_sample.csv");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#14092A] shadow-sm transition-all hover:border-[#6D28D9] hover:bg-purple-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#6D28D9]" />
              <span>Load Sample FSudoLab Leads (.csv)</span>
            </button>

            {contacts.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {contacts.length} Valid &bull; {duplicatesCount} Duplicate
                {duplicatesCount === 1 ? "" : "s"} Removed &bull;{" "}
                {unsubscribedCount} Unsubscribed Filtered
              </span>
            )}
          </div>

          {/* Preview Table (Top 3 rows) */}
          <div className="overflow-hidden rounded-xl border border-purple-100/80">
            {contacts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#475569]">
                No contacts loaded yet. Click{" "}
                <span className="font-semibold text-[#14092A]">
                  &ldquo;Load Sample FSudoLab Leads (.csv)&rdquo;
                </span>{" "}
                or choose a saved list above to preview cleaned contacts.
              </div>
            ) : (
              <div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-purple-100 bg-purple-50/70 text-[#475569]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Name</th>
                        <th className="px-3.5 py-2.5 font-semibold">Company</th>
                        <th className="px-3.5 py-2.5 font-semibold">Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-100/70">
                      {previewContacts.map((c) => (
                        <tr key={c.id} className="hover:bg-[#FAF8FF]/70">
                          <td className="px-3.5 py-2.5">
                            <div className="font-semibold text-[#14092A]">
                              {c.name}
                            </div>
                            <div className="text-[11px] text-[#475569]">
                              {c.email}
                            </div>
                          </td>
                          <td className="px-3.5 py-2.5 font-medium text-[#14092A]">
                            {c.company}
                          </td>
                          <td className="px-3.5 py-2.5 text-[#475569]">
                            {c.context}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Preview Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-purple-100 bg-[#FAF8FF] px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-[#475569]">
                    Showing top {previewContacts.length} of {contacts.length}{" "}
                    valid contacts
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFullListModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View Full List ({contacts.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveContactList(
                          displayFileName ?? "Cleaned_Contacts.csv"
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14092A] transition-colors hover:border-[#6D28D9] hover:bg-purple-50"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5 text-[#6D28D9]" />
                      <span>Save Contact List</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Card — Saved AI Campaign Settings */}
      <div className={`relative rounded-2xl border border-purple-100/80 bg-white shadow-sm ${openSendingTimeIndex === null ? "overflow-hidden" : "z-30 overflow-visible"}`}>
        <div className="flex items-start justify-between gap-3 rounded-t-2xl border-b border-purple-100 bg-purple-50/70 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-[#14092A]">
              Saved AI Campaign Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              AI uses these saved instructions to write your email drafts.
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#14092A]">
                Campaign Goal
              </label>
              <OwnerSelect
                value={settings.goal}
                options={CAMPAIGN_GOAL_OPTIONS}
                onChange={(goal) =>
                  onUpdateSettings({ ...settings, goal })
                }
                ariaLabel="Campaign Goal"
                containerClassName="mt-1.5 w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14092A]">
                Tone
              </label>
              <OwnerSelect
                value={settings.tone}
                options={TONE_OPTIONS}
                onChange={(tone) =>
                  onUpdateSettings({ ...settings, tone })
                }
                ariaLabel="Tone"
                containerClassName="mt-1.5 w-full"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-instructions"
              className="block text-xs font-semibold text-[#14092A]"
            >
              AI Instructions
            </label>
            <textarea
              id="ai-instructions"
              rows={3}
              value={settings.instructions}
              onChange={(e) =>
                onUpdateSettings({ ...settings, instructions: e.target.value })
              }
              className="mt-1.5 w-full resize-none rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="draft-count"
                className="block text-xs font-semibold text-[#14092A]"
              >
                Number of Drafts to Create
              </label>
              <input
                id="draft-count"
                type="number"
                min={1}
                max={100}
                value={settings.draftCount}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    draftCount: Number(e.target.value) || 1,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="contacts-per-batch"
                className="block text-xs font-semibold text-[#14092A]"
              >
                Contacts per Batch
              </label>
              <input
                id="contacts-per-batch"
                type="number"
                min={1}
                max={50}
                value={settings.contactsPerBatch}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    contactsPerBatch: Number(e.target.value) || 1,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="block text-xs font-semibold text-[#14092A]">
                Daily Sending Times
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569]">
                <Clock className="h-3 w-3 text-[#6D28D9]" />
                30–90s natural delay
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {sendingTimeValues.map((time, index) => {
                const timeParts = getTimeParts(time);
                const pickerOpen = openSendingTimeIndex === index;
                return (
                  <div
                    key={`sending-time-${index}`}
                    data-sending-time-picker={index}
                    className={`relative w-full sm:w-40 ${pickerOpen ? "z-40" : ""}`}
                  >
                    <div className="flex items-center rounded-xl border border-purple-200 bg-white focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-purple-500/20">
                      <input
                        type="text"
                        value={time}
                        onChange={(event) =>
                          handleUpdateSendingTime(index, event.target.value)
                        }
                        onBlur={() => handleBlurSendingTime(index)}
                        placeholder="9:00 AM"
                        aria-label={`Daily sending time ${index + 1}`}
                        aria-invalid={Boolean(
                          sendingTimeError &&
                            (!toTimeInputValue(time) ||
                              isSendingTimeTaken(index, time))
                        )}
                        className="min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3 py-2 text-sm font-semibold text-[#14092A] outline-none focus:ring-0"
                      />
                      <button
                        type="button"
                        onClick={(event) => {
                          if (pickerOpen) {
                            setOpenSendingTimeIndex(null);
                          } else {
                            handleOpenSendingTimePicker(
                              index,
                              event.currentTarget
                            );
                          }
                        }}
                        aria-label={`Choose daily sending time ${index + 1}`}
                        aria-haspopup="dialog"
                        aria-expanded={pickerOpen}
                        aria-controls={`daily-time-picker-${index}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-r-xl text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        <Clock className="h-4 w-4" />
                      </button>
                      {sendingTimeValues.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSendingTime(index)}
                          aria-label={`Remove daily sending time ${index + 1}`}
                          className="flex h-9 w-8 shrink-0 items-center justify-center rounded-r-xl text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {pickerOpen && (
                      <div
                        id={`daily-time-picker-${index}`}
                        role="dialog"
                        aria-label={`Choose daily sending time ${index + 1}`}
                        style={{ maxHeight: `${sendingTimePickerMaxHeight}px` }}
                        className={`fixed inset-x-3 bottom-[4.75rem] z-[70] mx-auto w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-purple-100 bg-white p-3.5 shadow-[0_16px_44px_rgba(20,9,42,0.2)] sm:absolute sm:inset-x-auto sm:left-0 sm:mx-0 sm:w-64 ${
                          sendingTimePickerPlacement === "above"
                            ? "sm:bottom-full sm:mb-2"
                            : "sm:top-full sm:mt-2"
                        }`}
                      >
                        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-purple-50/70 px-3 py-2.5">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                              Set sending time
                            </p>
                            <p
                              aria-live="polite"
                              className="mt-0.5 text-lg font-bold leading-tight text-[#14092A]"
                            >
                              {timeParts.hour}:{timeParts.minute} {timeParts.period}
                            </p>
                          </div>
                          <Clock className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <TimeWheelColumn
                            label="Hour"
                            values={HOUR_VALUES}
                            value={String(timeParts.hour).padStart(2, "0")}
                            onChange={(hour) =>
                              handleSelectSendingTime(index, {
                                ...timeParts,
                                hour: Number(hour),
                              })
                            }
                          />
                          <TimeWheelColumn
                            label="Minute"
                            values={MINUTE_VALUES}
                            value={timeParts.minute}
                            onChange={(minute) =>
                              handleSelectSendingTime(index, {
                                ...timeParts,
                                minute,
                              })
                            }
                          />
                        </div>
                        <div className="mt-2.5">
                          <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                            Period
                          </p>
                          <div
                            role="group"
                            aria-label="Period"
                            className="grid grid-cols-2 gap-1 rounded-xl bg-purple-50 p-1"
                          >
                            {(["AM", "PM"] as const).map((period) => {
                              const periodTime = `${timeParts.hour}:${timeParts.minute} ${period}`;
                              const unavailable = isSendingTimeTaken(
                                index,
                                periodTime
                              );
                              return (
                                <button
                                  key={period}
                                  type="button"
                                  disabled={unavailable}
                                  aria-pressed={timeParts.period === period}
                                  aria-label={`${period}${unavailable ? ", already used" : ""}`}
                                  onClick={() =>
                                    handleSelectSendingTime(index, {
                                      ...timeParts,
                                      period,
                                    })
                                  }
                                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                    timeParts.period === period
                                      ? "bg-[#6D28D9] text-white shadow-sm"
                                      : "text-[#475569] hover:bg-purple-100"
                                  }`}
                                >
                                  {period}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {sendingTimeError && (
                          <p role="alert" className="mt-2 text-center text-xs text-red-600">
                            {sendingTimeError}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpenSendingTimeIndex(null)}
                          className="mt-3 w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
                        >
                          Done
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={handleAddSendingTime}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/60 px-3 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add time
              </button>
            </div>
            {sendingTimeError && openSendingTimeIndex === null && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {sendingTimeError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onSaveAndGenerate}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-600/20 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Save Settings &amp; Auto-Generate Drafts</span>
            </button>

            <button
              type="button"
              onClick={onGenerateExtra}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#14092A] shadow-sm transition-all hover:border-[#6D28D9] hover:bg-purple-50"
            >
              <Plus className="h-4 w-4 text-[#6D28D9]" />
              <span>Generate Extra Draft</span>
            </button>
          </div>
        </div>
      </div>

      {/* View Full Contact List Modal (Current Campaign) */}
      {fullListModalOpen && (
        <ContactListViewerModal
          title={displayFileName ?? "Cleaned Contact List"}
          contacts={contacts}
          filteredContacts={filteredContacts}
          onClose={() => setFullListModalOpen(false)}
          onUpdateContact={onUpdateContact}
          onRemoveContact={onRemoveContact}
          onRestoreFilteredContact={onRestoreFilteredContact}
          onDeleteFilteredContact={onDeleteFilteredContact}
        />
      )}

      {/* Saved Contact Lists Modal (Fixed size matching View Full List) */}
      {savedListsModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="saved-lists-modal-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
          >
            <div
              aria-hidden="true"
              onClick={() => setSavedListsModalOpen(false)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            />
            <div className="owner-portal-dialog relative z-10 flex h-[82vh] max-h-[680px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white">
                <div>
                  <h3
                    id="saved-lists-modal-title"
                    className="text-base font-bold"
                  >
                    Saved Contact Lists ({savedContactLists.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-purple-200/80">
                    Preview a previously cleaned contact list before loading it
                    into your campaign.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSavedListsModalOpen(false)}
                  aria-label="Close saved contact lists"
                  className="rounded-lg p-1.5 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-3.5 p-5 sm:p-6">
                {/* Search & Show Toolbar */}
                <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#475569]" />
                    <input
                      type="text"
                      value={savedSearchQuery}
                      onChange={(e) => {
                        setSavedSearchQuery(e.target.value);
                        setSavedPage(1);
                      }}
                      placeholder="Search saved lists..."
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] py-1.5 pl-8 pr-3 text-xs text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>

                  <OwnerSelect
                    value={savedShowLimit}
                    options={SAVED_LISTS_SHOW_OPTIONS}
                    onChange={(value) => {
                      setSavedShowLimit(value);
                      setSavedPage(1);
                    }}
                    ariaLabel={`Show ${savedShowLimit} saved lists`}
                    containerClassName="w-[132px]"
                  />
                </div>

                {/* Scrollable Saved Lists Container */}
                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {visibleSavedLists.length === 0 ? (
                    <div className="flex h-full min-h-[200px] items-center justify-center rounded-xl border border-purple-100 bg-[#FAF8FF] p-8 text-center text-xs text-[#475569]">
                      {savedContactLists.length === 0
                        ? 'No saved contact lists yet. Upload a CSV or load sample leads and click "Save Contact List".'
                        : "No saved contact lists match your search."}
                    </div>
                  ) : (
                    visibleSavedLists.map((list) => {
                      const dupCount = list.filteredContacts.filter(
                        (c) => c.reason === "Duplicate Email"
                      ).length;
                      const unsubCount = list.filteredContacts.filter(
                        (c) => c.reason === "Unsubscribed"
                      ).length;
                      const isLoaded = displayFileName === list.name;

                      return (
                        <div
                          key={list.id}
                          className="flex flex-col gap-3 rounded-xl border border-purple-100 bg-[#FAF8FF]/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-bold text-[#14092A]">
                                {list.name}
                              </span>
                              {isLoaded && (
                                <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#475569]">
                              {list.contacts.length} valid contacts &bull;{" "}
                              {dupCount} duplicates &bull; {unsubCount}{" "}
                              unsubscribed &bull; Saved {list.uploadedAt}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewSavedList(list)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-purple-600/20 transition-opacity hover:opacity-95"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View List</span>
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
                    })
                  )}
                </div>

                <div className="shrink-0">
                  <PaginationFooter
                    currentPage={savedSafePage}
                    totalPages={savedTotalPages}
                    startItem={savedStartItem}
                    endItem={savedEndItem}
                    totalItems={savedTotalItems}
                    itemLabel="lists"
                    onPageChange={(page) => setSavedPage(page)}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Preview Saved List before Loading or Canceling */}
      {previewSavedList && (
        <ContactListViewerModal
          title={previewSavedList.name}
          contacts={previewSavedList.contacts}
          filteredContacts={previewSavedList.filteredContacts}
          onClose={() => setPreviewSavedList(null)}
          onLoadList={() => {
            setUploadedFileName(previewSavedList.name);
            onLoadSavedList(previewSavedList);
            setPreviewSavedList(null);
            setSavedListsModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
