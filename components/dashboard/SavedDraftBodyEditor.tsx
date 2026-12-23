"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Ellipsis,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Printer,
  Redo2,
  RemoveFormatting,
  Sparkles,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import {
  ColorPaletteSection,
  extractBodyHTML,
  extractBodyText,
  renderEditableBody,
} from "./EditDraftModal";
import {
  OwnerSelect,
  type OwnerSelectOption,
} from "./owner/OwnerSelect";

export interface SavedDraftBodyEditorHandle {
  getBody: () => { body: string; bodyHtml: string };
}

interface SavedDraftBodyEditorProps {
  body: string;
  bodyHtml?: string | null;
  resetKey: string;
  subject: string;
  category: string;
  onSubjectChange: (subject: string) => void;
  onDirty: () => void;
}

const FONT_FAMILY_OPTIONS: OwnerSelectOption<string>[] = [
  { value: "Arial, sans-serif", label: "Sans Serif" },
  { value: "Georgia, serif", label: "Serif" },
  { value: "monospace", label: "Monospace" },
];

const FONT_SIZE_OPTIONS: OwnerSelectOption<string>[] = [
  { value: "2", label: "Small" },
  { value: "3", label: "Normal" },
  { value: "5", label: "Large" },
  { value: "7", label: "Huge" },
];

const TEXT_ALIGNMENT_OPTIONS = [
  { value: "justifyLeft", label: "Left", Icon: AlignLeft },
  { value: "justifyCenter", label: "Center", Icon: AlignCenter },
  { value: "justifyRight", label: "Right", Icon: AlignRight },
] as const;

function safeHttpsLink(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export const SavedDraftBodyEditor = forwardRef<
  SavedDraftBodyEditorHandle,
  SavedDraftBodyEditorProps
>(function SavedDraftBodyEditor(
  { body, bodyHtml, resetKey, subject, category, onSubjectChange, onDirty },
  ref
) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const linkUrlRef = useRef<HTMLInputElement | null>(null);
  const [isEmpty, setIsEmpty] = useState(!body.trim());
  const [formattingOpen, setFormattingOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [fontFamily, setFontFamily] = useState("Arial, sans-serif");
  const [fontSize, setFontSize] = useState("3");
  const [textAlignment, setTextAlignment] =
    useState<(typeof TEXT_ALIGNMENT_OPTIONS)[number]["value"]>("justifyLeft");
  const [textColor, setTextColor] = useState("#000000");
  const [backgroundColor, setBackgroundColor] = useState("transparent");
  const [formatMenuOpen, setFormatMenuOpen] = useState<"colors" | "alignment" | null>(
    null
  );
  const [printError, setPrintError] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpInstruction, setHelpInstruction] = useState("");
  const [helpError, setHelpError] = useState<string | null>(null);
  const [isHelping, setIsHelping] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    renderEditableBody(editor, body, bodyHtml ?? "");
    setIsEmpty(!extractBodyText(editor).trim());
    savedRangeRef.current = null;
  }, [body, bodyHtml, resetKey]);

  useEffect(() => {
    if (linkOpen) linkUrlRef.current?.focus();
  }, [linkOpen]);

  useImperativeHandle(
    ref,
    () => ({
      getBody: () => {
        const editor = editorRef.current;
        return editor
          ? { body: extractBodyText(editor), bodyHtml: extractBodyHTML(editor) }
          : { body, bodyHtml: bodyHtml ?? "" };
      },
    }),
    [body, bodyHtml]
  );

  const captureSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    if (
      editor &&
      selection?.rangeCount &&
      anchorNode &&
      (anchorNode === editor || editor.contains(anchorNode))
    ) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    if (!editor) return null;
    editor.focus();
    const selection = window.getSelection();
    const range = savedRangeRef.current;
    if (range && editor.contains(range.commonAncestorContainer)) {
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    return { editor, selection };
  };

  const exec = (command: string, value?: string) => {
    const result = restoreSelection();
    if (!result) return;
    document.execCommand(command, false, value);
    captureSelection();
    const nextBody = extractBodyText(result.editor);
    setIsEmpty(!nextBody.trim());
    onDirty();
  };

  const clearFormatting = () => {
    const result = restoreSelection();
    if (!result) return;
    document.execCommand("removeFormat");
    document.execCommand("justifyLeft");
    document.execCommand("foreColor", false, "#000000");
    document.execCommand("hiliteColor", false, "transparent");
    document.execCommand("fontName", false, "Arial");
    document.execCommand("fontSize", false, "3");
    setFontFamily("Arial, sans-serif");
    setFontSize("3");
    setTextAlignment("justifyLeft");
    setTextColor("#000000");
    setBackgroundColor("transparent");
    setFormatMenuOpen(null);
    captureSelection();
    setIsEmpty(!extractBodyText(result.editor).trim());
    onDirty();
  };

  const openLinkForm = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    savedRangeRef.current =
      editor &&
      selection?.rangeCount &&
      anchorNode &&
      (anchorNode === editor || editor.contains(anchorNode))
        ? selection.getRangeAt(0).cloneRange()
        : null;
    setLinkText(selection?.toString() ?? "");
    setLinkUrl("");
    setLinkError(null);
    setFormattingOpen(false);
    setLinkOpen(true);
  };

  const insertLink = () => {
    const href = safeHttpsLink(linkUrl.trim());
    if (!href) {
      setLinkError("Enter a valid HTTPS link.");
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;
    let range = savedRangeRef.current;
    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }

    const label = linkText.trim() || range.toString().trim() || new URL(href).hostname;
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = label;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.className = "text-[#6D28D9] underline";

    const selection = window.getSelection();
    editor.focus();
    selection?.removeAllRanges();
    selection?.addRange(range);
    document.execCommand("insertHTML", false, anchor.outerHTML);
    captureSelection();
    setIsEmpty(!extractBodyText(editor).trim());
    onDirty();
    setLinkOpen(false);
    setLinkError(null);
    setLinkText("");
    setLinkUrl("");
    savedRangeRef.current = null;
  };

  const handleHelpWithWriting = async () => {
    const instruction = helpInstruction.trim();
    if (!instruction) {
      setHelpError("Tell the AI how you want the draft improved.");
      return;
    }
    const editor = editorRef.current;
    if (!editor) {
      setHelpError("The email editor is unavailable. Reopen this draft and try again.");
      return;
    }

    setHelpError(null);
    setIsHelping(true);
    try {
      const response = await fetch("/api/drafts/help-write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction,
          subject,
          body: extractBodyText(editor),
          name: "[Name]",
          company: "[Company]",
          context: category,
        }),
      });
      const data = await response.json() as {
        error?: unknown;
        subject?: unknown;
        body?: unknown;
      };
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "AI writing assistance failed."
        );
      }
      if (
        typeof data.subject !== "string" ||
        !data.subject.trim() ||
        typeof data.body !== "string" ||
        !data.body.trim()
      ) {
        throw new Error("AI returned an incomplete draft. Please try again.");
      }

      onSubjectChange(data.subject);
      renderEditableBody(editor, data.body);
      setIsEmpty(!data.body.trim());
      savedRangeRef.current = null;
      onDirty();
      setHelpOpen(false);
    } catch (error) {
      setHelpError(
        error instanceof Error ? error.message : "AI writing assistance failed."
      );
    } finally {
      setIsHelping(false);
    }
  };

  const insertMergeField = (field: string) => {
    exec("insertText", field);
  };

  const printDraft = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setPrintError("Allow pop-ups to print this draft.");
      return;
    }

    const editor = editorRef.current;
    if (!editor) {
      printWindow.close();
      setPrintError("The email editor is unavailable. Reopen this draft and try again.");
      return;
    }

    printWindow.opener = null;
    const printDocument = printWindow.document;
    printDocument.title = subject.trim() || "AImail draft";

    const style = printDocument.createElement("style");
    style.textContent = `
      body { margin: 0; padding: 48px; color: #14092A; font: 14px/1.6 Arial, sans-serif; }
      main { max-width: 760px; margin: 0 auto; }
      h1 { margin: 0 0 24px; padding-bottom: 12px; border-bottom: 1px solid #E2E8F0; font-size: 18px; }
      .message { overflow-wrap: anywhere; }
      @media print { body { padding: 0; } }
    `;

    const main = printDocument.createElement("main");
    const heading = printDocument.createElement("h1");
    heading.textContent = subject.trim() || "(No subject)";
    const message = printDocument.createElement("div");
    message.className = "message";
    message.innerHTML = extractBodyHTML(editor);
    main.append(heading, message);
    printDocument.head.replaceChildren(style);
    printDocument.body.replaceChildren(main);
    printWindow.addEventListener("afterprint", () => printWindow.close(), {
      once: true,
    });
    printWindow.focus();
    printWindow.print();
    setPrintError(null);
    setMoreMenuOpen(false);
  };

  const ActiveAlignmentIcon =
    TEXT_ALIGNMENT_OPTIONS.find((option) => option.value === textAlignment)?.Icon ??
    AlignLeft;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {helpOpen && (
        <div className="mb-2 rounded-xl border border-purple-200 bg-purple-50/70 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95]">
              <Sparkles className="h-3.5 w-3.5" />
              Help me write
            </p>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label="Close writing assistance"
              className="rounded-md p-1 text-[#64748B] hover:bg-purple-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="min-w-0 flex-1 text-[10px] font-medium text-[#475569]">
              What should the AI improve?
              <textarea
                value={helpInstruction}
                onChange={(event) => {
                  setHelpInstruction(event.target.value);
                  if (helpError) setHelpError(null);
                }}
                maxLength={500}
                rows={2}
                placeholder="For example: Make this shorter and warmer."
                className="mt-1 w-full resize-y rounded-lg border border-purple-100 bg-white px-2.5 py-2 text-xs text-[#14092A] focus:border-[#6D28D9] focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleHelpWithWriting()}
              disabled={isHelping}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3 py-2 text-xs font-semibold text-white disabled:cursor-wait disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isHelping ? "Writing..." : "Generate"}
            </button>
          </div>
          {helpError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600">
              {helpError}
            </p>
          )}
        </div>
      )}

      {linkOpen && (
        <div
          className="mb-2 grid grid-cols-1 gap-2 rounded-xl border border-purple-200 bg-white p-3 sm:grid-cols-[1fr_1.5fr_auto_auto]"
        >
          <label className="text-[10px] font-semibold text-[#475569]">
            Link text
            <input
              value={linkText}
              onChange={(event) => setLinkText(event.target.value)}
              placeholder="Text to display"
              className="mt-1 w-full rounded-lg border border-purple-100 bg-[#FAF8FF] px-2.5 py-2 text-xs text-[#14092A]"
            />
          </label>
          <label className="text-[10px] font-semibold text-[#475569]">
            HTTPS URL
            <input
              ref={linkUrlRef}
              value={linkUrl}
              onChange={(event) => {
                setLinkUrl(event.target.value);
                if (linkError) setLinkError(null);
              }}
              type="url"
              required
              placeholder="https://example.com"
              className="mt-1 w-full rounded-lg border border-purple-100 bg-[#FAF8FF] px-2.5 py-2 text-xs text-[#14092A]"
            />
          </label>
          <button
            type="button"
            onClick={insertLink}
            className="self-end rounded-lg bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="self-end rounded-lg border border-purple-200 px-3 py-2 text-xs font-semibold text-[#475569]"
          >
            Cancel
          </button>
          {linkError && (
            <p role="alert" className="text-xs font-medium text-red-600 sm:col-span-4">
              {linkError}
            </p>
          )}
        </div>
      )}

      <div className="relative mt-2 min-h-0 flex-1">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          aria-label="Saved draft email body"
          onMouseUp={captureSelection}
          onKeyUp={captureSelection}
          onInput={() => {
            captureSelection();
            const editor = editorRef.current;
            if (editor) setIsEmpty(!extractBodyText(editor).trim());
            onDirty();
          }}
          aria-labelledby="saved-draft-email-body-label"
          className="draft-rich-text-editor min-h-40 h-full w-full flex-grow shrink-0 overflow-y-auto px-4 py-4 text-[15px] leading-7 text-[#14092A] focus:outline-none sm:px-5 sm:text-base"
        />
        {isEmpty && (
          <p className="pointer-events-none absolute left-3.5 top-3.5 text-sm text-[#94A3B8]">
            Hi [Name], we&apos;d love to help [Company]...
          </p>
        )}
      </div>
      <div className="relative flex shrink-0 flex-wrap items-center gap-1 rounded-xl border border-purple-100 bg-[#FAF8FF] px-2.5 py-1.5">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setHelpOpen((open) => !open)}
          aria-expanded={helpOpen}
          title="Help me write"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#6D28D9] hover:bg-purple-100"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Help me write
        </button>
        <span className="mx-1 h-4 w-px bg-purple-200" />
        {[
          { label: "Undo", command: "undo", Icon: Undo2 },
          { label: "Redo", command: "redo", Icon: Redo2 },
        ].map(({ label, command, Icon }) => (
          <button
            key={label}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => exec(command)}
            title={label}
            aria-label={label}
            className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-purple-200" />
        {[
          { label: "Bold", command: "bold", Icon: Bold },
          { label: "Italic", command: "italic", Icon: Italic },
          { label: "Underline", command: "underline", Icon: Underline },
          { label: "Bulleted list", command: "insertUnorderedList", Icon: List },
          { label: "Numbered list", command: "insertOrderedList", Icon: ListOrdered },
        ].map(({ label, command, Icon }) => (
          <button
            key={label}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => exec(command)}
            title={label}
            aria-label={label}
            className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-purple-200" />
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setFormattingOpen((open) => !open);
            setFormatMenuOpen(null);
            setMoreMenuOpen(false);
          }}
          aria-expanded={formattingOpen}
          aria-label="More formatting options"
          title="More formatting options"
          className={`rounded-lg px-2 py-1 text-sm font-bold ${
            formattingOpen ? "bg-purple-100 text-[#6D28D9]" : "text-[#475569] hover:bg-purple-100"
          }`}
        >
          Aa
        </button>
        <span className="mx-1 h-4 w-px bg-purple-200" />
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={openLinkForm}
          title="Insert HTTPS link"
          aria-label="Insert link"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>Link</span>
        </button>
        <div className="relative ml-auto">
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setMoreMenuOpen((open) => !open);
              setFormattingOpen(false);
              setFormatMenuOpen(null);
              setPrintError(null);
            }}
            aria-label="More options"
            aria-expanded={moreMenuOpen}
            title="More options"
            className={`rounded-lg p-1.5 transition-colors ${
              moreMenuOpen
                ? "bg-purple-100 text-[#6D28D9]"
                : "text-[#475569] hover:bg-purple-100 hover:text-[#6D28D9]"
            }`}
          >
            <Ellipsis className="h-4 w-4" />
          </button>
          {moreMenuOpen && (
            <div
              role="menu"
              aria-label="More draft options"
              className="owner-portal-dialog absolute bottom-full right-0 z-40 mb-2 w-52 overflow-hidden rounded-xl border border-purple-200 bg-white p-1 shadow-xl"
            >
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                Merge fields
              </p>
              {[
                ["[Name]", "Name"],
                ["[Company]", "Company"],
                ["[Email]", "Email"],
              ].map(([field, label]) => (
                <button
                  key={field}
                  type="button"
                  role="menuitem"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    insertMergeField(field);
                    setMoreMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
                >
                  <span>{label}</span>
                  <code className="text-[10px] text-[#64748B]">{field}</code>
                </button>
              ))}
              <div className="my-1 border-t border-purple-100" />
              <button
                type="button"
                role="menuitem"
                onClick={printDraft}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print draft
              </button>
              {printError && (
                <p role="alert" className="px-2.5 py-2 text-xs font-medium text-red-600">
                  {printError}
                </p>
              )}
            </div>
          )}
        </div>
        {formattingOpen && (
          <div className="absolute bottom-full left-0 z-30 mb-2 flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 rounded-xl border border-purple-200 bg-white p-2 shadow-xl">
            <OwnerSelect<string>
              ariaLabel="Font family"
              value={fontFamily}
              options={FONT_FAMILY_OPTIONS}
              onChange={(value) => {
                setFontFamily(value);
                exec("fontName", value);
              }}
              containerClassName="w-36"
              portalOptions
            />
            <OwnerSelect<string>
              ariaLabel="Text size"
              value={fontSize}
              options={FONT_SIZE_OPTIONS}
              onChange={(value) => {
                setFontSize(value);
                exec("fontSize", value);
              }}
              containerClassName="w-28"
              portalOptions
            />
            {[
              { label: "Bold", command: "bold", Icon: Bold },
              { label: "Italic", command: "italic", Icon: Italic },
              { label: "Underline", command: "underline", Icon: Underline },
            ].map(({ label, command, Icon }) => (
              <button
                key={label}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => exec(command)}
                title={label}
                aria-label={label}
                className="rounded-lg p-2 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-purple-200" />
            <div className="relative">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() =>
                  setFormatMenuOpen((open) => open === "colors" ? null : "colors")
                }
                aria-label="Text and background color"
                aria-expanded={formatMenuOpen === "colors"}
                title="Text and background color"
                className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1.5 transition-colors ${
                  formatMenuOpen === "colors"
                    ? "bg-purple-100 text-[#6D28D9]"
                    : "text-[#475569] hover:bg-purple-100 hover:text-[#6D28D9]"
                }`}
              >
                <span className="flex flex-col items-center text-sm font-bold leading-none">
                  A
                  <span
                    className="mt-0.5 h-0.5 w-3.5 rounded-full"
                    style={{ backgroundColor: textColor }}
                  />
                </span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {formatMenuOpen === "colors" && (
                <div
                  role="dialog"
                  aria-label="Background and text colors"
                  className="owner-portal-dialog absolute bottom-full left-0 z-40 mb-2 flex w-[min(448px,calc(100vw-24px))] gap-3 rounded-xl border border-purple-200 bg-white p-3 shadow-xl"
                >
                  <ColorPaletteSection
                    label="Background color"
                    value={backgroundColor}
                    allowNoColor
                    onChange={(value) => {
                      setBackgroundColor(value);
                      exec("hiliteColor", value);
                      setFormatMenuOpen(null);
                    }}
                  />
                  <ColorPaletteSection
                    label="Text color"
                    value={textColor}
                    onChange={(value) => {
                      setTextColor(value);
                      exec("foreColor", value);
                      setFormatMenuOpen(null);
                    }}
                  />
                </div>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() =>
                  setFormatMenuOpen((open) =>
                    open === "alignment" ? null : "alignment"
                  )
                }
                aria-label="Text alignment"
                aria-expanded={formatMenuOpen === "alignment"}
                title="Text alignment"
                className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1.5 transition-colors ${
                  formatMenuOpen === "alignment"
                    ? "bg-purple-100 text-[#6D28D9]"
                    : "text-[#475569] hover:bg-purple-100 hover:text-[#6D28D9]"
                }`}
              >
                <ActiveAlignmentIcon className="h-4 w-4" />
                <ChevronDown className="h-3 w-3" />
              </button>
              {formatMenuOpen === "alignment" && (
                <div
                  role="group"
                  aria-label="Text alignment options"
                  className="owner-portal-dialog absolute bottom-full left-0 z-40 mb-2 flex flex-col gap-1 rounded-xl border border-purple-200 bg-white p-1.5 shadow-xl"
                >
                  {TEXT_ALIGNMENT_OPTIONS.map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      aria-label={`${label} align`}
                      aria-pressed={textAlignment === value}
                      title={`${label} align`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setTextAlignment(value);
                        exec(value);
                        setFormatMenuOpen(null);
                      }}
                      className={`rounded-lg p-2 transition-colors ${
                        textAlignment === value
                          ? "bg-purple-100 text-[#6D28D9]"
                          : "text-[#475569] hover:bg-purple-50 hover:text-[#6D28D9]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="mx-1 h-5 w-px bg-purple-200" />
            {[
              { label: "Decrease indent", command: "outdent", Icon: IndentDecrease },
              { label: "Increase indent", command: "indent", Icon: IndentIncrease },
              { label: "Bulleted list", command: "insertUnorderedList", Icon: List },
              { label: "Numbered list", command: "insertOrderedList", Icon: ListOrdered },
              { label: "Clear formatting", command: "clearFormatting", Icon: RemoveFormatting },
            ].map(({ label, command, Icon }) => (
              <button
                key={label}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (command === "clearFormatting") {
                    clearFormatting();
                    return;
                  }
                  exec(command);
                }}
                title={label}
                aria-label={label}
                className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-100 hover:text-[#6D28D9]"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
