"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bold,
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  FileDown,
  Italic,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Trash2,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import type { DraftItem, SavedEmailItem } from "./types";

interface EditDraftModalProps {
  draft: DraftItem;
  savedEmails: SavedEmailItem[];
  mode?: "pending" | "queue";
  onSaveAndClose: (updates: Partial<DraftItem>) => void;
  onSaveToLibrary: (updates: Partial<DraftItem>) => void;
  onSaveAndApprove: (updates: Partial<DraftItem>) => void;
  onReject: () => void;
  onMoveBack?: () => void;
}

export function EditDraftModal({
  draft,
  savedEmails,
  mode = "pending",
  onSaveAndClose,
  onSaveToLibrary,
  onSaveAndApprove,
  onReject,
  onMoveBack,
}: EditDraftModalProps) {
  const [subject, setSubject] = useState(draft.subject);
  const [fontFamily, setFontFamily] = useState("Sans Serif");
  const [fontSize, setFontSize] = useState("3");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerText = draft.body;
    }
  }, [draft.body]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
  };

  const getBodyText = () => editorRef.current?.innerText ?? draft.body;

  const handleImportSaved = (item: SavedEmailItem) => {
    const personalizedSubject = item.subject
      .replaceAll("[Name]", draft.name)
      .replaceAll("[Company]", draft.company);
    const personalizedBody = item.body
      .replaceAll("[Name]", draft.name)
      .replaceAll("[Company]", draft.company);
    setSubject(personalizedSubject);
    if (editorRef.current) {
      editorRef.current.innerText = personalizedBody;
    }
    setLibraryOpen(false);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onSaveAndClose({ subject, body: getBodyText() });
        }
      }}
    >
      <div className="owner-portal-dialog relative z-10 flex h-[84vh] max-h-[760px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
        {/* Gmail-style Top Title Bar */}
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-3.5 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-sm font-bold">
              Edit Draft &mdash; {draft.name}
            </span>
            <span className="hidden rounded-full bg-purple-500/25 px-2.5 py-0.5 text-[11px] font-medium text-purple-200 sm:inline-block">
              {draft.company}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSaveAndClose({ subject, body: getBodyText() })}
            title="Save & Close"
            aria-label="Save & Close"
            className="rounded-lg p-1 text-purple-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* To Row + Import from Saved Library */}
        <div className="relative flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-purple-100 px-5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-12 font-semibold text-[#475569]">To</span>
            <span className="font-medium text-[#14092A]">
              {draft.name} &lt;{draft.email}&gt;
            </span>
            <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
              {draft.context}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setLibraryOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Import from Saved Library</span>
              <ChevronDown className="h-3 w-3" />
            </button>

            {libraryOpen && (
              <div className="absolute right-0 top-full z-20 mt-1.5 w-80 overflow-hidden rounded-xl border border-purple-200 bg-white shadow-xl">
                <div className="border-b border-purple-100 bg-purple-50/70 px-3.5 py-2 text-[11px] font-bold text-[#14092A]">
                  Choose a Saved Email
                </div>
                <div className="max-h-60 divide-y divide-purple-50 overflow-y-auto">
                  {savedEmails.length === 0 ? (
                    <p className="px-3.5 py-4 text-center text-xs text-[#475569]">
                      No saved emails yet.
                    </p>
                  ) : (
                    savedEmails.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleImportSaved(item)}
                        className="w-full px-3.5 py-2.5 text-left transition-colors hover:bg-purple-50/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[#14092A]">
                            {item.title}
                          </span>
                          <span className="shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                            {item.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#475569]">
                          {item.subject}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Subject Row */}
        <div className="flex shrink-0 items-center gap-2.5 border-b border-purple-100 px-5 py-2.5 text-xs">
          <label
            htmlFor="gmail-draft-subject"
            className="w-12 shrink-0 font-semibold text-[#475569]"
          >
            Subject
          </label>
          <input
            id="gmail-draft-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-transparent text-sm font-semibold text-[#14092A] focus:outline-none"
          />
        </div>

        {/* Rich Text Editor Body */}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          aria-label="Email Message"
          className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-[#14092A] focus:outline-none"
        />

        {/* Formatting Toolbar + Actions */}
        <div className="shrink-0 space-y-3 border-t border-purple-100 bg-white px-5 py-3.5">
          {/* Gmail-style Formatting Bar */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-purple-100 bg-[#FAF8FF] px-2.5 py-1.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("undo")}
              title="Undo"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("redo")}
              title="Redo"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-purple-200" />

            <select
              value={fontFamily}
              onChange={(e) => {
                setFontFamily(e.target.value);
                const map: Record<string, string> = {
                  "Sans Serif": "Arial, sans-serif",
                  Serif: "Georgia, serif",
                  Monospace: "monospace",
                };
                exec("fontName", map[e.target.value] ?? "Arial, sans-serif");
              }}
              aria-label="Font family"
              className="rounded-lg bg-transparent px-2 py-1 text-xs font-medium text-[#14092A] focus:outline-none hover:bg-purple-100"
            >
              <option value="Sans Serif">Sans Serif</option>
              <option value="Serif">Serif</option>
              <option value="Monospace">Monospace</option>
            </select>

            <select
              value={fontSize}
              onChange={(e) => {
                setFontSize(e.target.value);
                exec("fontSize", e.target.value);
              }}
              aria-label="Text size"
              className="rounded-lg bg-transparent px-2 py-1 text-xs font-medium text-[#14092A] focus:outline-none hover:bg-purple-100"
            >
              <option value="2">Small</option>
              <option value="3">Normal</option>
              <option value="5">Large</option>
            </select>

            <span className="mx-1 h-4 w-px bg-purple-200" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("bold")}
              title="Bold"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("italic")}
              title="Italic"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("underline")}
              title="Underline"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
            >
              <Underline className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-purple-200" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("insertUnorderedList")}
              title="Bulleted list"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("insertOrderedList")}
              title="Numbered list"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-purple-200" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("removeFormat")}
              title="Clear formatting"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
            >
              <RemoveFormatting className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Bottom Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  mode === "queue"
                    ? onSaveAndClose({ subject, body: getBodyText() })
                    : onSaveAndApprove({ subject, body: getBodyText() })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2.5 text-xs font-semibold !text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-95"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {mode === "queue" ? "Save" : "Save & Approve"}
              </button>
              <button
                type="button"
                onClick={() =>
                  onSaveToLibrary({ subject, body: getBodyText() })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Save to Library</span>
              </button>
            </div>

            <button
              type="button"
              onClick={mode === "queue" ? onMoveBack : onReject}
              className={`inline-flex items-center gap-1.5 rounded-xl border bg-white px-4 py-2.5 text-xs font-semibold transition-colors ${
                mode === "queue"
                  ? "border-purple-200 text-[#6D28D9] hover:bg-purple-50"
                  : "border-red-200 text-red-600 hover:bg-red-50"
              }`}
            >
              {mode === "queue" ? (
                <Undo2 className="h-3.5 w-3.5" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>{mode === "queue" ? "Move Back to Pending" : "Reject"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
