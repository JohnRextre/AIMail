"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_DRAFT_ATTACHMENT_SIZE,
  isAllowedAttachment,
} from "@/lib/campaign-defaults";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Ellipsis,
  Eye,
  FileDown,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Paperclip,
  Printer,
  Redo2,
  RemoveFormatting,
  Send,
  Sparkles,
  Trash2,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import type {
  ContactRow,
  DraftAttachment,
  DraftItem,
  SavedEmailItem,
} from "./types";

function replaceRecipientFields(
  value: string,
  name: string,
  company: string,
  email: string
) {
  return value
    .replaceAll("[Name]", name || "[Name]")
    .replaceAll("[Company]", company || "[Company]")
    .replaceAll("[Email]", email || "[Email]");
}

function safeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function renderEditableBody(editor: HTMLDivElement, body: string, bodyHtml = "") {
  renderEditableHtml(editor, body, bodyHtml);
}

function getDraftAttachmentUrl(draftId: string, attachmentId: string, preview = false) {
  const params = new URLSearchParams({ draftId, attachmentId });
  if (preview) params.set("preview", "true");
  return `/api/leads/pending/attachments?${params}`;
}

function isSafeColor(value: string) {
  if (/url\(|var\(/i.test(value)) return null;
  const colorProbe = document.createElement("span");
  colorProbe.style.color = value;
  return colorProbe.style.color || null;
}

export function sanitizeRichTextHTML(value: string) {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const output = document.createElement("div");
  const allowedTags = new Set([
    "a", "b", "blockquote", "br", "div", "em", "font", "i", "li", "ol",
    "p", "span", "strike", "strong", "u", "ul",
  ]);
  const removedTags = new Set(["iframe", "object", "script", "style", "svg", "template"]);

  const appendSafeNode = (parent: HTMLElement, node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(document.createTextNode(node.textContent ?? ""));
      return;
    }
    if (!(node instanceof HTMLElement)) return;

    const tag = node.tagName.toLowerCase();
    if (removedTags.has(tag)) return;
    if (!allowedTags.has(tag)) {
      node.childNodes.forEach((child) => appendSafeNode(parent, child));
      return;
    }

    const clean = document.createElement(tag);
    if (tag === "a") {
      const href = safeHttpsUrl(node.getAttribute("href") ?? "");
      if (href) {
        clean.setAttribute("href", href);
        clean.setAttribute("target", "_blank");
        clean.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (tag === "font") {
      const color = isSafeColor(node.getAttribute("color") ?? "");
      if (color) clean.setAttribute("color", color);
      const size = node.getAttribute("size");
      if (size && /^[1-7]$/.test(size)) clean.setAttribute("size", size);
      const face = node.getAttribute("face");
      if (face === "Arial, sans-serif" || face === "Georgia, serif" || face === "monospace") {
        clean.setAttribute("face", face);
      }
    }

    const color = isSafeColor(node.style.color);
    if (color) clean.style.color = color;
    const backgroundColor = isSafeColor(node.style.backgroundColor);
    if (backgroundColor) clean.style.backgroundColor = backgroundColor;
    const alignment = node.style.textAlign;
    if (alignment === "left" || alignment === "center" || alignment === "right" || alignment === "justify") {
      clean.style.textAlign = alignment;
    }
    const fontSize = node.style.fontSize;
    if (/^(?:xx-small|x-small|small|medium|large|x-large|xx-large|[1-7]|(?:\d+(?:\.\d+)?)(?:px|pt|em|rem|%))$/i.test(fontSize)) {
      clean.style.fontSize = fontSize;
    }
    node.childNodes.forEach((child) => appendSafeNode(clean, child));
    parent.append(clean);
  };

  parsed.body.childNodes.forEach((node) => appendSafeNode(output, node));
  return output.innerHTML;
}

function renderEditableHtml(editor: HTMLDivElement, body: string, bodyHtml: string) {
  editor.replaceChildren();
  if (bodyHtml.trim()) {
    editor.innerHTML = sanitizeRichTextHTML(bodyHtml);
    return;
  }
  const lines = body.split(/\r?\n/);
  lines.forEach((line, lineIndex) => {
    const urlPattern = /https:\/\/[^\s<>"']+/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = urlPattern.exec(line)) !== null) {
      const linkText = match[0].replace(/[),.!?;:]+$/, "");
      const punctuation = match[0].slice(linkText.length);
      const href = safeHttpsUrl(linkText);
      if (!href) continue;

      editor.append(document.createTextNode(line.slice(lastIndex, match.index)));
      const link = document.createElement("a");
      link.href = href;
      link.textContent = linkText;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "text-[#6D28D9] underline";
      editor.append(link, document.createTextNode(punctuation));
      lastIndex = match.index + match[0].length;
    }
    editor.append(document.createTextNode(line.slice(lastIndex)));
    if (lineIndex < lines.length - 1) editor.append(document.createElement("br"));
  });
}

export function extractBodyText(editor: HTMLDivElement) {
  const clone = editor.cloneNode(true) as HTMLDivElement;
  clone.querySelectorAll("a").forEach((link) => {
    const label = link.textContent?.trim() ?? "";
    const href = safeHttpsUrl(link.getAttribute("href") ?? "");
    const sameDestination = label && safeHttpsUrl(label) === href;
    link.replaceWith(document.createTextNode(
      href && label && !sameDestination ? `${label} (${href})` : label || href || ""
    ));
  });
  return clone.innerText;
}

export function extractBodyHTML(editor: HTMLDivElement) {
  return sanitizeRichTextHTML(editor.innerHTML);
}

function formatFileSize(size: number) {
  if (size <= 0) return "0 KB";
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.ceil(size / 1024))} KB`;
}

interface ToolbarSelectOption {
  value: string;
  label: string;
}

interface ToolbarSelectProps {
  value: string;
  options: ToolbarSelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
}

function ToolbarSelect({ value, options, onChange, ariaLabel }: ToolbarSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex h-8 min-w-24 items-center justify-between gap-2 rounded-lg border border-purple-200 bg-white px-2.5 text-xs font-medium text-[#14092A] shadow-sm transition-colors hover:border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
      >
        <span className="truncate">{selectedOption?.label ?? value}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label={`${ariaLabel} options`}
          className="owner-portal-dialog absolute bottom-full left-0 z-40 mb-2 max-h-56 min-w-full overflow-y-auto rounded-xl border border-purple-200 bg-white p-1 shadow-xl"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={value === option.value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`flex min-h-9 w-full items-center rounded-lg px-2.5 text-left text-xs transition-colors ${
                value === option.value
                  ? "bg-purple-50 font-semibold text-[#6D28D9]"
                  : "text-[#14092A] hover:bg-purple-50"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const FONT_FAMILY_OPTIONS: ToolbarSelectOption[] = [
  { value: "Sans Serif", label: "Sans Serif" },
  { value: "Serif", label: "Serif" },
  { value: "Monospace", label: "Monospace" },
];

const FONT_SIZE_OPTIONS: ToolbarSelectOption[] = [
  { value: "2", label: "Small" },
  { value: "3", label: "Normal" },
  { value: "5", label: "Large" },
  { value: "7", label: "Huge" },
];

const TEXT_ALIGNMENT_OPTIONS = [
  { value: "justifyLeft", label: "Left", Icon: AlignLeft },
  { value: "justifyCenter", label: "Center", Icon: AlignCenter },
  { value: "justifyRight", label: "Right", Icon: AlignRight },
];

const GMAIL_COLOR_ROWS = [
  ["#000000", "#434343", "#666666", "#999999", "#B7B7B7", "#CCCCCC", "#D9D9D9", "#EFEFEF", "#F3F3F3", "#FFFFFF"],
  ["#980000", "#FF0000", "#FF9900", "#FFFF00", "#00FF00", "#00FFFF", "#4A86E8", "#0000FF", "#9900FF", "#FF00FF"],
  ["#E6B8AF", "#F4CCCC", "#FCE5CD", "#FFF2CC", "#D9EAD3", "#D0E0E3", "#C9DAF8", "#CFE2F3", "#D9D2E9", "#EAD1DC"],
  ["#DD7E6B", "#EA9999", "#F9CB9C", "#FFE599", "#B6D7A8", "#A2C4C9", "#A4C2F4", "#9FC5E8", "#B4A7D6", "#D5A6BD"],
  ["#CC4125", "#E06666", "#F6B26B", "#FFD966", "#93C47D", "#76A5AF", "#6D9EEB", "#6FA8DC", "#8E7CC3", "#C27BA0"],
  ["#A61C00", "#CC0000", "#E69138", "#F1C232", "#6AA84F", "#45818E", "#3C78D8", "#3D85C6", "#674EA7", "#A64D79"],
  ["#85200C", "#990000", "#B45F06", "#BF9000", "#38761D", "#134F5C", "#1155CC", "#0B5394", "#351C75", "#741B47"],
];

export interface ColorPaletteSectionProps {
  label: string;
  value: string;
  allowNoColor?: boolean;
  onChange: (value: string) => void;
}

export function ColorPaletteSection({
  label,
  value,
  allowNoColor = false,
  onChange,
}: ColorPaletteSectionProps) {
  return (
    <section className="min-w-0 flex-1">
      <div className="mb-2 flex h-5 items-center justify-between gap-1">
        <h3 className="truncate text-xs font-medium text-[#14092A]">{label}</h3>
        {allowNoColor && (
          <button
            type="button"
            aria-label="No background color"
            aria-pressed={value === "transparent"}
            title="No background color"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChange("transparent")}
            className={`shrink-0 rounded px-1 text-[10px] font-medium ${
              value === "transparent"
                ? "bg-purple-100 text-[#6D28D9]"
                : "text-[#64748B] hover:bg-purple-50"
            }`}
          >
            None
          </button>
        )}
      </div>
      <div role="group" aria-label={`${label} swatches`} className="grid grid-cols-10 gap-0.5">
        {GMAIL_COLOR_ROWS.flatMap((row, rowIndex) =>
          row.map((color, colorIndex) => {
            const selected = value.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={`${rowIndex}-${colorIndex}`}
                type="button"
                aria-label={`${label} ${color}`}
                aria-pressed={selected}
                title={color}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onChange(color)}
                className={`relative aspect-square min-w-0 rounded-[1px] border ${
                  selected ? "z-10 border-[#14092A] ring-1 ring-white" : "border-white/80 hover:z-10 hover:border-[#14092A]"
                }`}
                style={{ backgroundColor: color }}
              >
                {selected && <Check className="absolute inset-0 m-auto h-3 w-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />}
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}

interface EditDraftModalProps {
  draft: DraftItem;
  savedEmails: SavedEmailItem[];
  campaignContacts?: ContactRow[];
  campaignTemplate?: SavedEmailItem;
  attachmentsAvailable?: boolean;
  richTextAvailable?: boolean;
  mode?: "pending" | "queue" | "campaign";
  onAutosave?: (updates: Pick<DraftItem, "subject" | "body" | "bodyHtml">) => Promise<void>;
  onSaveAndClose: (updates: Partial<DraftItem>) => void | Promise<void>;
  onSaveToLibrary?: (updates: Partial<DraftItem>) => void | Promise<void>;
  onSaveAndApprove: (updates: Partial<DraftItem>, attachments?: File[]) => void | Promise<void>;
  onSendManually?: (updates: Partial<DraftItem>) => void | Promise<void>;
  onReject: () => void;
  onMoveBack?: () => void;
}

export function EditDraftModal({
  draft,
  savedEmails,
  campaignContacts = [],
  campaignTemplate,
  attachmentsAvailable = true,
  richTextAvailable = true,
  mode = "pending",
  onAutosave,
  onSaveAndClose,
  onSaveToLibrary,
  onSaveAndApprove,
  onSendManually,
  onReject,
  onMoveBack,
}: EditDraftModalProps) {
  const [subject, setSubject] = useState(draft.subject);
  const [campaignContactId, setCampaignContactId] = useState(
    campaignContacts.find((contact) => contact.email === draft.email)?.id ?? "custom"
  );
  const [campaignRecipientName, setCampaignRecipientName] = useState(draft.name);
  const [campaignRecipientCompany, setCampaignRecipientCompany] = useState(draft.company);
  const [campaignRecipientEmail, setCampaignRecipientEmail] = useState(draft.email);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [fontFamily, setFontFamily] = useState("Sans Serif");
  const [fontSize, setFontSize] = useState("3");
  const [textAlignment, setTextAlignment] = useState("justifyLeft");
  const [textColor, setTextColor] = useState("#000000");
  const [backgroundColor, setBackgroundColor] = useState("transparent");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [attachments, setAttachments] = useState<DraftAttachment[]>(draft.attachments ?? []);
  const [campaignAttachmentFiles, setCampaignAttachmentFiles] = useState<File[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<DraftAttachment | null>(null);
  const [recipientPreview, setRecipientPreview] = useState<{
    subject: string;
    bodyHtml: string;
    bodyText: string;
  } | null>(null);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
  const [removingAttachmentId, setRemovingAttachmentId] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [linkFormOpen, setLinkFormOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [formattingOpen, setFormattingOpen] = useState(false);
  const [formatMenuOpen, setFormatMenuOpen] = useState<"colors" | "alignment" | null>(null);
  const [printError, setPrintError] = useState<string | null>(null);
  const [helpPanelOpen, setHelpPanelOpen] = useState(false);
  const [helpInstruction, setHelpInstruction] = useState("");
  const [isHelping, setIsHelping] = useState(false);
  const [helpError, setHelpError] = useState<string | null>(null);
  const [autosaveStatus, setAutosaveStatus] = useState<"saved" | "unsaved" | "saving" | "error">("saved");
  const [autosaveError, setAutosaveError] = useState<string | null>(null);
  const [isSavingAction, setIsSavingAction] = useState(false);
  const [saveActionFeedback, setSaveActionFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const backdropPointerDownRef = useRef(false);
  const linkUrlInputRef = useRef<HTMLInputElement | null>(null);
  const savedLinkRangeRef = useRef<Range | null>(null);
  const savedEditorRangeRef = useRef<Range | null>(null);
  const formatMenuRef = useRef<HTMLDivElement | null>(null);
  const renderedDraftIdRef = useRef<string | null>(null);
  const autosaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const autosaveVersionRef = useRef(0);
  const autosavePendingCountRef = useRef(0);
  const autosaveCallbackRef = useRef(onAutosave);
  const lastSavedSnapshotRef = useRef(JSON.stringify({
    subject: draft.subject,
    body: draft.body,
    bodyHtml: draft.bodyHtml ?? "",
  }));

  useEffect(() => {
    autosaveCallbackRef.current = onAutosave;
  }, [onAutosave]);

  useEffect(() => {
    if (!onAutosave || autosaveStatus === "saved") return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [autosaveStatus, onAutosave]);

  useEffect(() => {
    if (renderedDraftIdRef.current === draft.id) return;
    renderedDraftIdRef.current = draft.id;
    if (editorRef.current) {
      renderEditableBody(editorRef.current, draft.body, draft.bodyHtml ?? "");
    }
  }, [draft.id, draft.body, draft.bodyHtml]);

  useEffect(() => () => {
    if (autosaveTimeoutRef.current) clearTimeout(autosaveTimeoutRef.current);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (linkFormOpen) linkUrlInputRef.current?.focus();
  }, [linkFormOpen]);

  useEffect(() => {
    if (!formatMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !formatMenuRef.current?.contains(event.target)) {
        setFormatMenuOpen(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFormatMenuOpen(null);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [formatMenuOpen]);

  const captureEditorSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    if (
      editor &&
      selection?.rangeCount &&
      anchorNode &&
      (anchorNode === editor || editor.contains(anchorNode))
    ) {
      savedEditorRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const exec = (command: string, value?: string) => {
    const editor = editorRef.current;
    if (!editor) return;

    const editorHadFocus =
      document.activeElement === editor || editor.contains(document.activeElement);
    if (editorHadFocus) captureEditorSelection();
    editor.focus();
    const selection = window.getSelection();
    const savedRange = savedEditorRangeRef.current;
    if (
      savedRange &&
      (savedRange.commonAncestorContainer === editor || editor.contains(savedRange.commonAncestorContainer)) &&
      !editorHadFocus
    ) {
      selection?.removeAllRanges();
      selection?.addRange(savedRange);
    }
    document.execCommand(command, false, value);
    captureEditorSelection();
    scheduleAutosave();
  };

  const clearFormatting = () => {
    const editor = editorRef.current;
    if (!editor) return;

    const editorHadFocus =
      document.activeElement === editor || editor.contains(document.activeElement);
    if (editorHadFocus) captureEditorSelection();
    editor.focus();

    const selection = window.getSelection();
    const savedRange = savedEditorRangeRef.current;
    if (
      savedRange &&
      (savedRange.commonAncestorContainer === editor || editor.contains(savedRange.commonAncestorContainer)) &&
      !editorHadFocus
    ) {
      selection?.removeAllRanges();
      selection?.addRange(savedRange);
    }

    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    const startNode = range?.startContainer;
    const startElement = startNode instanceof HTMLElement ? startNode : startNode?.parentElement;
    const list = startElement?.closest("ul, ol");
    const hasSelection = Boolean(range && !range.collapsed);
    const formattingBlocks: HTMLElement[] = [];
    const addFormattingBlocks = (element: HTMLElement | null | undefined) => {
      for (let current = element; current && current !== editor; current = current.parentElement) {
        if (
          ["BLOCKQUOTE", "DIV", "LI", "P"].includes(current.tagName) &&
          !formattingBlocks.includes(current)
        ) {
          formattingBlocks.push(current);
        }
      }
    };
    addFormattingBlocks(startElement);
    addFormattingBlocks(
      range?.endContainer instanceof HTMLElement
        ? range.endContainer
        : range?.endContainer.parentElement,
    );
    if (range && hasSelection) {
      editor.querySelectorAll<HTMLElement>("blockquote, div, li, p").forEach((element) => {
        if (range.intersectsNode(element) && !formattingBlocks.includes(element)) {
          formattingBlocks.push(element);
        }
      });
    }

    document.execCommand("removeFormat");
    if (list) {
      document.execCommand(list.tagName.toLowerCase() === "ul" ? "insertUnorderedList" : "insertOrderedList");
    }
    document.execCommand("justifyLeft");
    formattingBlocks.forEach((element) => {
      if (editor.contains(element)) {
        element.style.removeProperty("text-align");
        if (element.style.length === 0) element.removeAttribute("style");
      }
    });
    if (!hasSelection) {
      document.execCommand("foreColor", false, "#000000");
      document.execCommand("hiliteColor", false, "transparent");
      document.execCommand("fontName", false, "Arial");
      document.execCommand("fontSize", false, "3");
    }

    setFontFamily("Sans Serif");
    setFontSize("3");
    setTextAlignment("justifyLeft");
    setTextColor("#000000");
    setBackgroundColor("transparent");
    captureEditorSelection();
    scheduleAutosave();
  };

  const getBodyText = () => (
    editorRef.current ? extractBodyText(editorRef.current) : draft.body
  );
  const getBodyHtml = () => (
    editorRef.current ? extractBodyHTML(editorRef.current) : draft.bodyHtml ?? ""
  );
  const previewRecipientName =
    mode === "campaign" ? campaignRecipientName.trim() : draft.name.trim();
  const previewRecipientEmail =
    mode === "campaign" ? campaignRecipientEmail.trim() : draft.email.trim();
  const previewRecipient = previewRecipientEmail
    ? `${previewRecipientName ? `${previewRecipientName} ` : ""}<${previewRecipientEmail}>`
    : previewRecipientName || "(No recipient email)";
  const resolveMergeFields = (value: string) =>
    replaceRecipientFields(
      value,
      mode === "campaign" ? campaignRecipientName : draft.name,
      mode === "campaign" ? campaignRecipientCompany : draft.company,
      mode === "campaign" ? campaignRecipientEmail : draft.email
    );
  const openRecipientPreview = () => {
    setRecipientPreview({
      subject: resolveMergeFields(subject),
      bodyHtml: sanitizeRichTextHTML(resolveMergeFields(getBodyHtml())),
      bodyText: resolveMergeFields(getBodyText()),
    });
  };
  const getUpdates = () => ({
    subject: resolveMergeFields(subject),
    body: resolveMergeFields(getBodyText()),
    bodyHtml: resolveMergeFields(getBodyHtml()),
    attachments,
    ...(mode === "campaign"
      ? {
          name: campaignRecipientName,
          email: campaignRecipientEmail,
          company: campaignRecipientCompany,
        }
      : {}),
  });
  const getLibraryUpdates = () => ({
    subject,
    body: getBodyText(),
    bodyHtml: getBodyHtml(),
    attachments,
  });
  const getAutosaveUpdates = (subjectValue = subject) => ({
    subject: subjectValue,
    body: getBodyText(),
    bodyHtml: getBodyHtml(),
  });
  const getAutosaveSnapshot = (updates: Pick<DraftItem, "subject" | "body" | "bodyHtml">) =>
    JSON.stringify(updates);
  const handleCampaignContactChange = (contactId: string) => {
    setCampaignContactId(contactId);
    setCampaignError(null);

    const contact = campaignContacts.find((item) => item.id === contactId);
    const name = contact?.name ?? "";
    const company = contact?.company ?? "";
    const email = contact?.email ?? "";
    setCampaignRecipientName(name);
    setCampaignRecipientCompany(company);
    setCampaignRecipientEmail(email);

    if (!campaignTemplate) return;
    const nextSubject = replaceRecipientFields(
      campaignTemplate.subject,
      name,
      company,
      email
    );
    setSubject(nextSubject);
    const body = replaceRecipientFields(
      campaignTemplate.body,
      name,
      company,
      email
    );
    const bodyHtml = replaceRecipientFields(
      campaignTemplate.bodyHtml ?? "",
      name,
      company,
      email
    );
    if (editorRef.current) renderEditableBody(editorRef.current, body, bodyHtml);
    scheduleAutosave(nextSubject);
  };
  const validateCampaign = () => {
    if (
      !campaignRecipientName.trim() ||
      !campaignRecipientEmail.trim() ||
      !subject.trim() ||
      !getBodyText().trim()
    ) {
      setCampaignError(
        "Fill in recipient name, email, subject, and message before continuing."
      );
      return false;
    }
    setCampaignError(null);
    return true;
  };
  const persistAutosave = (
    updates: Pick<DraftItem, "subject" | "body" | "bodyHtml">,
    snapshot: string,
    version: number,
  ) => {
    autosavePendingCountRef.current += 1;
    const save = autosaveQueueRef.current.catch(() => undefined).then(async () => {
      if (version !== autosaveVersionRef.current) return;
      const callback = autosaveCallbackRef.current;
      if (!callback) return;
      await callback(updates);
      if (version === autosaveVersionRef.current) {
        lastSavedSnapshotRef.current = snapshot;
      }
    });
    void save.then(
      () => { autosavePendingCountRef.current -= 1; },
      () => { autosavePendingCountRef.current -= 1; },
    );
    autosaveQueueRef.current = save;
    return save;
  };
  const scheduleAutosave = (subjectValue = subject) => {
    setSaveActionFeedback(null);
    if (!autosaveCallbackRef.current) {
      setAutosaveStatus("unsaved");
      return;
    }
    const updates = getAutosaveUpdates(subjectValue);
    const snapshot = getAutosaveSnapshot(updates);
    if (snapshot === lastSavedSnapshotRef.current && autosavePendingCountRef.current === 0) {
      if (autosaveTimeoutRef.current) clearTimeout(autosaveTimeoutRef.current);
      autosaveTimeoutRef.current = null;
      autosaveVersionRef.current += 1;
      setAutosaveStatus("saved");
      setAutosaveError(null);
      return;
    }

    const version = ++autosaveVersionRef.current;
    setAutosaveStatus("unsaved");
    setAutosaveError(null);
    if (autosaveTimeoutRef.current) clearTimeout(autosaveTimeoutRef.current);
    autosaveTimeoutRef.current = setTimeout(() => {
      autosaveTimeoutRef.current = null;
      setAutosaveStatus("saving");
      void persistAutosave(updates, snapshot, version).then(
        () => {
          if (version === autosaveVersionRef.current) setAutosaveStatus("saved");
        },
        (error: unknown) => {
          if (version !== autosaveVersionRef.current) return;
          setAutosaveError(error instanceof Error ? error.message : "Could not save this draft.");
          setAutosaveStatus("error");
        },
      );
    }, 800);
  };
  const flushAutosave = async () => {
    if (!autosaveCallbackRef.current) return;
    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current);
      autosaveTimeoutRef.current = null;
    }

    const updates = getAutosaveUpdates();
    const snapshot = getAutosaveSnapshot(updates);
    if (snapshot === lastSavedSnapshotRef.current && autosavePendingCountRef.current === 0) {
      await autosaveQueueRef.current.catch(() => undefined);
      setAutosaveStatus("saved");
      setAutosaveError(null);
      return;
    }

    const version = ++autosaveVersionRef.current;
    setAutosaveStatus("saving");
    setAutosaveError(null);
    try {
      await persistAutosave(updates, snapshot, version);
      if (version === autosaveVersionRef.current) setAutosaveStatus("saved");
    } catch (error) {
      if (version === autosaveVersionRef.current) {
        setAutosaveError(error instanceof Error ? error.message : "Could not save this draft.");
        setAutosaveStatus("error");
      }
      throw error;
    }
  };
  const retryAutosave = () => {
    void flushAutosave().catch(() => undefined);
  };
  const runSaveAction = async (
    action: () => void | Promise<void>,
    successMessage?: string
  ) => {
    if (isAttachmentActionPending || isSavingAction) return;
    setIsSavingAction(true);
    setSaveActionFeedback(null);
    try {
      await flushAutosave();
      await action();
      if (successMessage) {
        setSaveActionFeedback({ tone: "success", message: successMessage });
      }
    } catch (error) {
      setSaveActionFeedback({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Could not save this draft.",
      });
    } finally {
      setIsSavingAction(false);
    }
  };
  const totalAttachmentSize = attachments.reduce((total, item) => total + item.fileSize, 0);
  const stagedAttachmentSize = campaignAttachmentFiles.reduce(
    (total, file) => total + file.size,
    0
  );
  const attachmentCount =
    attachments.length + (mode === "campaign" ? campaignAttachmentFiles.length : 0);
  const combinedAttachmentSize =
    totalAttachmentSize + (mode === "campaign" ? stagedAttachmentSize : 0);
  const campaignContactOptions: OwnerSelectOption<string>[] = [
    ...campaignContacts.map((contact) => ({
      value: contact.id,
      label: contact.company
        ? `${contact.name} — ${contact.company}`
        : contact.name,
    })),
    { value: "custom", label: "Custom Recipient" },
  ];
  const isAttachmentActionPending = isUploadingAttachments || removingAttachmentId !== null;
  const ActiveAlignmentIcon =
    TEXT_ALIGNMENT_OPTIONS.find((option) => option.value === textAlignment)?.Icon ?? AlignLeft;
  const handleSaveAndClose = () =>
    runSaveAction(() => onSaveAndClose(getUpdates()), "All changes saved.");
  const handleSaveToLibrary = () => {
    if (!onSaveToLibrary) return;
    return runSaveAction(
      () => onSaveToLibrary(getLibraryUpdates()),
      "This draft is in your Saved Drafts."
    );
  };
  const handleSaveAndApprove = () => {
    if (mode === "campaign" && !validateCampaign()) return;
    return runSaveAction(() =>
      onSaveAndApprove(
        getUpdates(),
        mode === "campaign" ? campaignAttachmentFiles : undefined
      ),
      mode === "campaign" ? "All changes saved to Pending Check." : "All changes saved."
    );
  };
  const handleSendManually = () => {
    if (!validateCampaign()) return;
    if (campaignAttachmentFiles.length > 0) {
      setCampaignError(
        "Manual send does not support attachments yet. Save this draft to Pending Check to keep the files."
      );
      return;
    }
    if (!onSendManually) {
      setCampaignError("Manual sending is unavailable.");
      return;
    }
    return runSaveAction(
      () => onSendManually(getUpdates()),
      "Marked as sent manually."
    );
  };

  const openLinkForm = () => {
    const selection = window.getSelection();
    savedLinkRangeRef.current = selection?.rangeCount
      ? selection.getRangeAt(0).cloneRange()
      : null;
    setLinkText(selection?.toString() ?? "");
    setLinkUrl("");
    setLinkError(null);
    setFormattingOpen(false);
    setMoreMenuOpen(false);
    setFormatMenuOpen(null);
    setLinkFormOpen(true);
  };

  const closeLinkForm = () => {
    setLinkFormOpen(false);
    setLinkError(null);
    savedLinkRangeRef.current = null;
  };

  const insertLink = () => {
    const href = safeHttpsUrl(linkUrl.trim());
    if (!href) {
      setLinkError("Enter a valid HTTPS link.");
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;
    let range = savedLinkRangeRef.current;
    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }

    const rangeParent = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? range.commonAncestorContainer as Element
      : range.commonAncestorContainer.parentElement;
    const existingLink = rangeParent?.closest("a");
    if (existingLink && editor.contains(existingLink)) {
      if (range.collapsed) {
        range.setStartAfter(existingLink);
        range.collapse(true);
      } else if (
        existingLink.contains(range.startContainer) &&
        existingLink.contains(range.endContainer)
      ) {
        const selectedText = range.toString().trim();
        const customLabel = linkText.trim();
        const updatedLink = existingLink.cloneNode(true) as HTMLAnchorElement;
        updatedLink.href = href;
        updatedLink.target = "_blank";
        updatedLink.rel = "noopener noreferrer";
        updatedLink.className = "text-[#6D28D9] underline";
        if (customLabel && customLabel !== selectedText) {
          updatedLink.textContent = customLabel;
        }
        const selection = window.getSelection();
        const linkRange = document.createRange();
        linkRange.selectNode(existingLink);
        editor.focus();
        selection?.removeAllRanges();
        selection?.addRange(linkRange);
        document.execCommand("insertHTML", false, updatedLink.outerHTML);
        captureEditorSelection();
        scheduleAutosave();
        setLinkFormOpen(false);
        setLinkError(null);
        setLinkText("");
        setLinkUrl("");
        savedLinkRangeRef.current = null;
        return;
      }
    }

    const label = linkText.trim() || range.toString().trim() || new URL(href).hostname;
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "text-[#6D28D9] underline";
    const selection = window.getSelection();
    editor.focus();
    selection?.removeAllRanges();
    selection?.addRange(range);
    document.execCommand("insertHTML", false, link.outerHTML);
    captureEditorSelection();
    scheduleAutosave();
    setLinkFormOpen(false);
    setLinkError(null);
    setLinkText("");
    setLinkUrl("");
    savedLinkRangeRef.current = null;
  };

  const handleAttachmentUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    setAttachmentError(null);
    if (mode === "campaign") {
      let currentSize =
        totalAttachmentSize +
        campaignAttachmentFiles.reduce((total, file) => total + file.size, 0);
      try {
        for (const file of files) {
          if (!isAllowedAttachment(file.name, file.type)) {
            throw new Error("Attach a PDF, JPG, or PNG file.");
          }
          if (file.size < 1 || file.size > MAX_ATTACHMENT_FILE_SIZE) {
            throw new Error("Each attachment must be 5 MB or smaller.");
          }
          if (currentSize + file.size > MAX_DRAFT_ATTACHMENT_SIZE) {
            throw new Error("Attachments for this draft cannot exceed 10 MB total.");
          }
          currentSize += file.size;
        }
        setCampaignAttachmentFiles((current) => [...current, ...files]);
      } catch (error) {
        setAttachmentError(error instanceof Error ? error.message : "Could not add the attachment.");
      }
      return;
    }

    setIsUploadingAttachments(true);
    let currentAttachments = attachments;
    let currentSize = totalAttachmentSize;
    try {
      const supabase = createBrowserSupabaseClient();
      for (const file of files) {
        if (!isAllowedAttachment(file.name, file.type)) {
          throw new Error("Attach a PDF, JPG, or PNG file.");
        }
        if (file.size < 1 || file.size > MAX_ATTACHMENT_FILE_SIZE) {
          throw new Error("Each attachment must be 5 MB or smaller.");
        }
        if (currentSize + file.size > MAX_DRAFT_ATTACHMENT_SIZE) {
          throw new Error("Attachments for this draft cannot exceed 10 MB total.");
        }

        const storagePath = `${draft.id}/${crypto.randomUUID()}`;
        const { error: uploadError } = await supabase.storage
          .from(DRAFT_ATTACHMENT_BUCKET)
          .upload(storagePath, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false,
          });
        if (uploadError) {
          if (/row-level security policy/i.test(uploadError.message)) {
            throw new Error(
              "Supabase blocked this upload. Run supabase/draft-attachments.sql in Supabase to apply the private storage policies, then reload."
            );
          }
          throw new Error(`Could not upload the attachment: ${uploadError.message}`);
        }

        let response: Response;
        try {
          response = await fetch("/api/leads/pending/attachments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              draftId: draft.id,
              fileName: file.name,
              contentType: file.type,
              fileSize: file.size,
              storagePath,
            }),
          });
        } catch {
          throw new Error("Could not confirm the uploaded attachment. Refresh this draft before trying again.");
        }
        const data = await response.json() as { error?: string; attachment?: DraftAttachment };
        if (!response.ok || !data.attachment) {
          const { error: cleanupError } = await supabase.storage
            .from(DRAFT_ATTACHMENT_BUCKET)
            .remove([storagePath]);
          throw new Error(cleanupError
            ? `${data.error || "Could not save the attachment details."} The uploaded file could not be cleaned up.`
            : data.error || "Could not upload the attachment.");
        }

        currentAttachments = [...currentAttachments, data.attachment];
        currentSize += data.attachment.fileSize;
        setAttachments(currentAttachments);
      }
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : "Could not upload the attachment.");
    } finally {
      setIsUploadingAttachments(false);
    }
  };

  const handleAttachmentRemove = async (attachmentId: string) => {
    setAttachmentError(null);
    setRemovingAttachmentId(attachmentId);
    try {
      const response = await fetch("/api/leads/pending/attachments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: draft.id, attachmentId }),
      });
      const data = await response.json() as { error?: string; warning?: string };
      if (!response.ok) {
        throw new Error(data.error || "Could not remove the attachment.");
      }
      setAttachments((current) => current.filter((item) => item.id !== attachmentId));
      if (data.warning) setAttachmentError(data.warning);
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : "Could not remove the attachment.");
    } finally {
      setRemovingAttachmentId(null);
    }
  };

  const handleImportSaved = (item: SavedEmailItem) => {
    const personalizedSubject = resolveMergeFields(item.subject);
    const personalizedBody = resolveMergeFields(item.body);
    const personalizedBodyHtml = item.bodyHtml
      ? resolveMergeFields(item.bodyHtml)
      : undefined;
    setSubject(personalizedSubject);
    if (editorRef.current) {
      renderEditableBody(editorRef.current, personalizedBody, personalizedBodyHtml ?? "");
    }
    scheduleAutosave(personalizedSubject);
    setLibraryOpen(false);
  };

  const handleHelpWithWriting = async () => {
    const instruction = helpInstruction.trim();
    if (!instruction) {
      setHelpError("Tell the AI how you want the draft improved.");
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
          body: getBodyText(),
          name: mode === "campaign" ? campaignRecipientName : draft.name,
          company: mode === "campaign" ? campaignRecipientCompany : draft.company,
          context: draft.context,
        }),
      });
      const data = await response.json() as {
        error?: unknown;
        subject?: unknown;
        body?: unknown;
      };
      if (!response.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "AI writing assistance failed.");
      }
      if (
        typeof data.subject !== "string" ||
        !data.subject.trim() ||
        typeof data.body !== "string" ||
        !data.body.trim()
      ) {
        throw new Error("AI returned an incomplete draft. Please try again.");
      }

      const editor = editorRef.current;
      if (!editor) throw new Error("The email editor is unavailable. Please reopen the draft.");
      setSubject(data.subject);
      renderEditableBody(editor, data.body);
      scheduleAutosave(data.subject);
      setHelpPanelOpen(false);
    } catch (error) {
      setHelpError(error instanceof Error ? error.message : "AI writing assistance failed.");
    } finally {
      setIsHelping(false);
    }
  };

  const printDraft = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setPrintError("Allow pop-ups to print this draft.");
      return;
    }

    printWindow.opener = null;
    const printDocument = printWindow.document;
    printDocument.title = subject.trim() || "AIMail draft";

    const style = printDocument.createElement("style");
    style.textContent = `
      body { margin: 0; padding: 48px; color: #14092A; font: 14px/1.6 Arial, sans-serif; }
      main { max-width: 760px; margin: 0 auto; }
      .recipient { margin: 0 0 24px; color: #475569; font-size: 12px; }
      h1 { margin: 0 0 24px; padding-bottom: 12px; border-bottom: 1px solid #E2E8F0; font-size: 18px; }
      .message { white-space: pre-wrap; overflow-wrap: anywhere; }
      @media print { body { padding: 0; } }
    `;

    const main = printDocument.createElement("main");
    const recipient = printDocument.createElement("p");
    recipient.className = "recipient";
    recipient.textContent = `To: ${
      mode === "campaign" ? campaignRecipientName : draft.name
    } <${mode === "campaign" ? campaignRecipientEmail : draft.email}>`;
    const heading = printDocument.createElement("h1");
    heading.textContent = subject.trim() || "(No subject)";
    const message = printDocument.createElement("div");
    message.className = "message";
    message.innerHTML = getBodyHtml();
    main.append(recipient, heading, message);
    printDocument.head.replaceChildren(style);
    printDocument.body.replaceChildren(main);
    printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
    printWindow.focus();
    printWindow.print();
    setPrintError(null);
    setMoreMenuOpen(false);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-0 backdrop-blur-sm lg:p-4"
      onPointerDown={(event) => {
        backdropPointerDownRef.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const isBackdropClick =
          event.target === event.currentTarget && backdropPointerDownRef.current;
        backdropPointerDownRef.current = false;
        if (isBackdropClick && !isAttachmentActionPending) {
          void handleSaveAndClose();
        }
      }}
    >
      <div className="owner-portal-dialog relative z-10 flex h-[100dvh] max-h-none w-full max-w-none flex-col overflow-hidden rounded-none border border-purple-200 bg-white shadow-2xl lg:h-[84vh] lg:max-h-[760px] lg:max-w-5xl lg:rounded-2xl">
        {/* Gmail-style Top Title Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-3 py-3.5 text-white sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-xs font-bold sm:text-sm">
              {mode === "campaign"
                ? "Use Draft in Campaign"
                : `Edit Draft — ${draft.name}`}
            </span>
            <span
              title={mode === "campaign" ? campaignTemplate?.title : draft.company}
              className="hidden max-w-64 truncate rounded-full bg-purple-500/25 px-2.5 py-0.5 text-[11px] font-medium text-purple-200 lg:inline-block"
            >
              {mode === "campaign" ? campaignTemplate?.title : draft.company}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {(onAutosave || mode === "campaign" || mode === "queue") && (
              <span
                role="status"
                aria-live="polite"
                className={`max-w-[120px] truncate text-[9px] sm:max-w-none sm:text-[10px] ${
                  autosaveStatus === "error" || saveActionFeedback?.tone === "error"
                    ? "text-rose-200"
                    : "text-purple-200"
                }`}
              >
                {onAutosave ? (
                  saveActionFeedback?.tone === "error" ? (
                    "Save failed"
                  ) : (
                    <>
                      {autosaveStatus === "saving" && "Saving…"}
                      {autosaveStatus === "unsaved" && "Unsaved changes"}
                      {autosaveStatus === "saved" && "All changes saved"}
                      {autosaveStatus === "error" && "Save failed"}
                    </>
                  )
                ) : saveActionFeedback?.tone === "success" ? (
                  saveActionFeedback.message
                ) : saveActionFeedback?.tone === "error" ? (
                  "Save failed"
                ) : mode === "queue" && autosaveStatus === "saved" ? (
                  "All changes saved"
                ) : (
                  "Unsaved changes"
                )}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleSaveAndClose()}
              disabled={isAttachmentActionPending || isSavingAction}
              title="Save & Close"
              aria-label="Save & Close"
              className="rounded-lg p-1 text-purple-200 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* To Row + Import from Saved Library */}
        <div className="relative flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-purple-100 px-3 py-2.5 text-xs sm:px-5">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <span className="w-8 shrink-0 font-semibold text-[#475569]">To</span>
            {mode === "campaign" ? (
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 min-[480px]:grid-cols-2 lg:grid-cols-4">
                <div className="min-w-0 text-[10px] font-semibold text-[#475569]">
                  <span className="mb-1 block">Contact</span>
                  <OwnerSelect
                    value={campaignContactId}
                    options={campaignContactOptions}
                    onChange={handleCampaignContactChange}
                    ariaLabel="Choose a contact or custom recipient"
                    containerClassName="w-full min-w-0"
                    portalOptions
                  />
                </div>
                <label className="min-w-0 text-[10px] font-semibold text-[#475569]">
                  Recipient Name
                  <input
                    type="text"
                    value={campaignRecipientName}
                    onChange={(event) => {
                      setCampaignRecipientName(event.target.value);
                      setCampaignError(null);
                      scheduleAutosave();
                    }}
                    placeholder="Recipient name"
                    className="mt-1 block w-full rounded-lg border border-purple-100 bg-[#FAF8FF] px-2.5 py-2 text-xs font-medium text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </label>
                <label className="min-w-0 text-[10px] font-semibold text-[#475569]">
                  Company
                  <input
                    type="text"
                    value={campaignRecipientCompany}
                    onChange={(event) => {
                      setCampaignRecipientCompany(event.target.value);
                      setCampaignError(null);
                      scheduleAutosave();
                    }}
                    placeholder="Company name"
                    className="mt-1 block w-full rounded-lg border border-purple-100 bg-[#FAF8FF] px-2.5 py-2 text-xs font-medium text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </label>
                <label className="min-w-0 text-[10px] font-semibold text-[#475569]">
                  Email Address
                  <input
                    type="email"
                    value={campaignRecipientEmail}
                    onChange={(event) => {
                      setCampaignRecipientEmail(event.target.value);
                      setCampaignError(null);
                      scheduleAutosave();
                    }}
                    placeholder="name@example.com"
                    className="mt-1 block w-full rounded-lg border border-purple-100 bg-[#FAF8FF] px-2.5 py-2 text-xs font-medium text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </label>
              </div>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[#14092A]">
                  {draft.name} &lt;{draft.email}&gt;
                </p>
                {draft.context && (
                  <p
                    title={
                      draft.context.startsWith("Lead Discovery:")
                        ? "Lead Discovery result details are available from the Pending Check list."
                        : draft.context
                    }
                    className="mt-1 max-w-full truncate rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9] sm:max-w-[480px]"
                  >
                    {draft.context.startsWith("Lead Discovery:")
                      ? "Lead Discovery result saved"
                      : draft.context}
                  </p>
                )}
              </div>
            )}
          </div>

          {mode !== "campaign" && <div className="relative">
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
                  Choose a Saved Draft
                </div>
                <div className="max-h-60 divide-y divide-purple-50 overflow-y-auto">
                  {savedEmails.length === 0 ? (
                    <p className="px-3.5 py-4 text-center text-xs text-[#475569]">
                      No saved drafts yet.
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
          </div>}
        </div>
        {campaignError && (
          <p
            role="alert"
            className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-800"
          >
            {campaignError}
          </p>
        )}

        {/* Subject Row */}
        <div className="flex shrink-0 items-center gap-2.5 border-b border-purple-100 px-3 py-2.5 text-xs sm:px-5">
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
            onChange={(event) => {
              const value = event.target.value;
              setSubject(value);
              scheduleAutosave(value);
            }}
            className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#14092A] focus:outline-none"
          />
          {onAutosave && autosaveStatus === "error" && (
            <button
              type="button"
              onClick={retryAutosave}
              className="shrink-0 rounded-lg border border-rose-200 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={openRecipientPreview}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] hover:bg-purple-50"
            aria-label="Preview as recipient"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>
        </div>
        {onAutosave && autosaveStatus === "error" && autosaveError && (
          <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-800">
            Could not autosave this draft: {autosaveError}
          </p>
        )}

        {/* Rich Text Editor Body */}
        <div
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            aria-label="Email Message"
            onMouseUp={captureEditorSelection}
            onKeyUp={captureEditorSelection}
            onInput={() => {
              captureEditorSelection();
              scheduleAutosave();
            }}
            className="draft-rich-text-editor min-h-40 flex-grow shrink-0 px-4 py-4 text-[15px] leading-7 text-[#14092A] focus:outline-none sm:px-5 sm:text-base"
          />
          {(attachmentCount > 0 ||
            attachmentError ||
            ((mode === "pending" || mode === "campaign") && !attachmentsAvailable)) && (
            <div className="border-t border-purple-100 bg-[#FAF8FF] px-4 py-3 sm:px-5">
              {attachmentCount > 0 && (
                <>
                  <ul className="flex flex-wrap gap-2">
                    {attachments.map((attachment) => (
                      <li
                        key={attachment.id}
                        className="flex max-w-full items-center gap-2 rounded-lg border border-purple-100 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                        <a
                          href={getDraftAttachmentUrl(draft.id, attachment.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-w-0 truncate font-medium text-[#6D28D9] underline"
                        >
                          {attachment.fileName}
                        </a>
                        {attachment.sourceType === "campaign_default" && (
                          <span className="shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-[9px] font-semibold text-[#6D28D9]">
                            Campaign default
                          </span>
                        )}
                        <span className="shrink-0 text-[10px] text-[#64748B]">
                          {formatFileSize(attachment.fileSize)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewAttachment(attachment)}
                          aria-label={`Preview ${attachment.fileName}`}
                          title={`Preview ${attachment.fileName}`}
                          className="shrink-0 rounded p-1 text-[#6D28D9] hover:bg-purple-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {mode === "pending" && (
                          <button
                            type="button"
                            onClick={() => void handleAttachmentRemove(attachment.id)}
                            disabled={removingAttachmentId === attachment.id || isUploadingAttachments}
                            aria-label={`Remove ${attachment.fileName}`}
                            className="shrink-0 rounded p-1 text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                    {mode === "campaign" &&
                      campaignAttachmentFiles.map((file, index) => (
                        <li
                          key={`${file.name}-${file.lastModified}-${file.size}-${index}`}
                          className="flex max-w-full items-center gap-2 rounded-lg border border-purple-100 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                          <span className="min-w-0 truncate font-medium text-[#14092A]">
                            {file.name}
                          </span>
                          <span className="shrink-0 text-[10px] text-[#64748B]">
                            {formatFileSize(file.size)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCampaignAttachmentFiles((current) =>
                                current.filter((_, fileIndex) => fileIndex !== index)
                              )
                            }
                            aria-label={`Remove ${file.name}`}
                            title={`Remove ${file.name}`}
                            className="shrink-0 rounded p-1 text-red-600 hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                  </ul>
                  <p className="mt-1.5 text-[10px] text-[#64748B]">
                    {attachmentCount} file{attachmentCount === 1 ? "" : "s"} · {formatFileSize(combinedAttachmentSize)} used
                  </p>
                </>
              )}
              {(mode === "pending" || mode === "campaign") && !attachmentsAvailable && (
                <p role="alert" className="text-xs font-medium text-amber-800">
                  Run <code>supabase/draft-attachments.sql</code> in Supabase to enable private file storage.
                </p>
              )}
              {mode === "campaign" && campaignAttachmentFiles.length > 0 && (
                <p className="mt-1 text-[10px] text-[#64748B]">
                  Files will be saved with the draft in Pending Check. Manual send does not support attachments yet.
                </p>
              )}
              {attachmentError && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">{attachmentError}</p>
              )}
            </div>
          )}
        </div>

        {/* Formatting Toolbar + Actions */}
        <div className="relative shrink-0 space-y-3 border-t border-purple-100 bg-white px-3 py-3 sm:px-5 sm:py-3.5">
          {helpPanelOpen && (
            <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Help me write
                </p>
                <button
                  type="button"
                  onClick={() => setHelpPanelOpen(false)}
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
              <p className="mt-1.5 text-[10px] text-[#64748B]">
                Review AI suggestions before saving.
              </p>
              {helpError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                  {helpError}
                </p>
              )}
            </div>
          )}

          {/* Gmail-style Formatting Bar */}
          <div className="relative flex flex-wrap items-center gap-1 rounded-xl border border-purple-100 bg-[#FAF8FF] px-2.5 py-1.5">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setHelpPanelOpen((open) => !open);
                setHelpError(null);
              }}
              aria-expanded={helpPanelOpen}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Help me write
            </button>

            <span className="mx-1 h-4 w-px bg-purple-200" />

            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => exec("undo")}
              title="Undo"
              aria-label="Undo"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => exec("redo")}
              title="Redo"
              aria-label="Redo"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#14092A]"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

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
                setMoreMenuOpen(false);
                setFormatMenuOpen(null);
              }}
              aria-label="Formatting options"
              aria-expanded={formattingOpen}
              title="Formatting options"
              className={`rounded-lg px-2 py-1.5 text-sm font-bold transition-colors ${
                formattingOpen ? "bg-purple-100 text-[#6D28D9]" : "text-[#475569] hover:bg-purple-100 hover:text-[#6D28D9]"
              }`}
            >
              Aa
            </button>

            {mode !== "queue" && (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={openLinkForm}
                title="Insert HTTPS link"
                aria-label="Insert link"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Link</span>
              </button>
            )}

            {(mode === "pending" || mode === "campaign") && (
              <label
                title={!attachmentsAvailable ? "Storage unavailable" : isUploadingAttachments ? "Uploading..." : "Attach files"}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9] ${
                  isUploadingAttachments || !attachmentsAvailable ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <Paperclip className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {isUploadingAttachments ? "Uploading..." : "Attach files"}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  disabled={isUploadingAttachments || !attachmentsAvailable}
                  onChange={handleAttachmentUpload}
                  aria-label="Attach files"
                  className="sr-only"
                />
              </label>
            )}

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
                  moreMenuOpen ? "bg-purple-100 text-[#6D28D9]" : "text-[#475569] hover:bg-purple-100 hover:text-[#6D28D9]"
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
                  {mode !== "queue" && (
                    <>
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
                            exec("insertText", field);
                            setMoreMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
                        >
                          <span>{label}</span>
                          <code className="text-[10px] text-[#64748B]">{field}</code>
                        </button>
                      ))}
                      <div className="my-1 border-t border-purple-100" />
                    </>
                  )}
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
              <div className="owner-portal-dialog absolute bottom-full left-0 z-30 mb-2 flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center gap-1.5 rounded-xl border border-purple-200 bg-white p-2 shadow-xl">
                <ToolbarSelect
                  value={fontFamily}
                  options={FONT_FAMILY_OPTIONS}
                  ariaLabel="Font family"
                  onChange={(value) => {
                    setFontFamily(value);
                    const map: Record<string, string> = {
                      "Sans Serif": "Arial, sans-serif",
                      Serif: "Georgia, serif",
                      Monospace: "monospace",
                    };
                    exec("fontName", map[value] ?? "Arial, sans-serif");
                  }}
                />
                <ToolbarSelect
                  value={fontSize}
                  options={FONT_SIZE_OPTIONS}
                  ariaLabel="Text size"
                  onChange={(value) => {
                    setFontSize(value);
                    exec("fontSize", value);
                  }}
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
                <div ref={formatMenuRef} className="contents">
                  <div className="relative">
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => setFormatMenuOpen((open) => open === "colors" ? null : "colors")}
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
                        <span className="mt-0.5 h-0.5 w-3.5 rounded-full" style={{ backgroundColor: textColor }} />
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
                      onClick={() => setFormatMenuOpen((open) => open === "alignment" ? null : "alignment")}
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
                    onClick={() => command === "clearFormatting" ? clearFormatting() : exec(command)}
                    title={label}
                    aria-label={label}
                    className="rounded-lg p-2 text-[#475569] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {mode === "pending" && !richTextAvailable && (
            <p role="status" className="text-[11px] text-amber-700">
              Formatting works in this editor, but to keep it after saving, run <code>supabase/draft-rich-text.sql</code> in Supabase.
            </p>
          )}

          {/* Bottom Action Buttons */}
          {mode === "campaign" ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={isSavingAction}
                onClick={() => void handleSaveAndClose()}
                className="w-full rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#14092A] disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <button
                  type="button"
                  disabled={isSavingAction}
                  onClick={() => void handleSaveAndApprove()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Save to Pending Check
                </button>
                <button
                  type="button"
                  disabled={isSavingAction}
                  onClick={() => void handleSendManually()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-600/25 transition-all hover:opacity-95 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Manually Now
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isAttachmentActionPending || isSavingAction}
                  onClick={() => void (
                    mode === "queue"
                      ? handleSaveAndClose()
                      : handleSaveAndApprove()
                  )}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2.5 text-xs font-semibold !text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-95"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {mode === "queue" ? "Save" : "Save & Approve"}
                </button>
                {onSaveToLibrary && (
                  <button
                    type="button"
                    disabled={isAttachmentActionPending || isSavingAction}
                    onClick={() => void handleSaveToLibrary()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
                  >
                    {saveActionFeedback?.tone === "success" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <BookmarkPlus className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {saveActionFeedback?.tone === "success"
                        ? "Saved to Library"
                        : "Save to Library"}
                    </span>
                  </button>
                )}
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
          )}
          {saveActionFeedback && (
            <p
              role={saveActionFeedback.tone === "error" ? "alert" : "status"}
              className={`text-xs font-medium ${
                saveActionFeedback.tone === "error"
                  ? "text-red-700"
                  : "text-emerald-700"
              }`}
            >
              {saveActionFeedback.message}
            </p>
          )}
        </div>

        {linkFormOpen && mode !== "queue" && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4"
            onClick={(event) => {
              if (event.target === event.currentTarget) closeLinkForm();
            }}
          >
            <form
              role="dialog"
              aria-modal="true"
              aria-labelledby="insert-link-title"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                insertLink();
              }}
              className="w-full max-w-md rounded-2xl border border-purple-200 bg-white p-4 shadow-2xl sm:p-5"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 id="insert-link-title" className="text-sm font-bold text-[#14092A]">
                    Insert link
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Add a clickable HTTPS link to your message.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeLinkForm}
                  aria-label="Close insert link"
                  className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <label htmlFor="draft-link-text" className="block text-xs font-semibold text-[#475569]">
                Link text
                <input
                  id="draft-link-text"
                  type="text"
                  value={linkText}
                  onChange={(event) => setLinkText(event.target.value)}
                  placeholder="Text to display (optional)"
                  className="mt-1.5 w-full rounded-lg border border-purple-200 bg-white px-3 py-2.5 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20"
                />
              </label>
              <label htmlFor="draft-link-url" className="mt-3 block text-xs font-semibold text-[#475569]">
                HTTPS URL
                <input
                  ref={linkUrlInputRef}
                  id="draft-link-url"
                  type="url"
                  value={linkUrl}
                  onChange={(event) => {
                    setLinkUrl(event.target.value);
                    if (linkError) setLinkError(null);
                  }}
                  placeholder="https://example.com"
                  autoComplete="url"
                  required
                  aria-invalid={Boolean(linkError)}
                  className="mt-1.5 w-full rounded-lg border border-purple-200 bg-white px-3 py-2.5 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20"
                />
              </label>
              {linkError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                  {linkError}
                </p>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeLinkForm}
                  className="rounded-lg border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-purple-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B18E6]"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Insert link
                </button>
              </div>
            </form>
          </div>
        )}

        {recipientPreview && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) setRecipientPreview(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="recipient-preview-title"
              className="owner-portal-dialog flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-purple-100 px-4 py-3 sm:px-6">
                <h2 id="recipient-preview-title" className="text-sm font-bold text-[#14092A]">
                  Email preview
                </h2>
                <button
                  type="button"
                  onClick={() => setRecipientPreview(null)}
                  aria-label="Close email preview"
                  className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
                <div className="draft-email-paper rounded-xl border border-slate-200 p-4 sm:p-6">
                  <dl className="space-y-2 border-b border-slate-200 pb-4 text-xs">
                  <div className="flex gap-2">
                    <dt className="w-12 shrink-0 text-[#64748B]">From</dt>
                    <dd className="text-[#14092A]">hello@fsudolab.com</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-12 shrink-0 text-[#64748B]">To</dt>
                    <dd className="break-all text-[#14092A]">
                      {previewRecipient}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-12 shrink-0 text-[#64748B]">Subject</dt>
                    <dd className="break-words font-semibold text-[#14092A]">
                      {recipientPreview.subject || "(No subject)"}
                    </dd>
                  </div>
                </dl>
                <div className="draft-email-preview py-5 text-sm leading-7 text-[#14092A]">
                  {recipientPreview.bodyHtml.trim() ? (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: recipientPreview.bodyHtml,
                      }}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap">{recipientPreview.bodyText}</p>
                  )}
                </div>
                {attachmentCount > 0 && (
                  <div className="border-t border-slate-200 pt-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Attachments ({attachmentCount})
                    </p>
                    <ul className="space-y-1">
                      {attachments.map((attachment) => (
                        <li key={attachment.id} className="flex items-center gap-2 text-xs text-slate-700">
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                          <span className="break-all">{attachment.fileName}</span>
                          <span className="shrink-0 text-slate-400">{formatFileSize(attachment.fileSize)}</span>
                        </li>
                      ))}
                      {mode === "campaign" &&
                        campaignAttachmentFiles.map((file, index) => (
                          <li
                            key={`${file.name}-${file.lastModified}-${file.size}-${index}`}
                            className="flex items-center gap-2 text-xs text-[#475569]"
                          >
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                            <span className="break-all">{file.name}</span>
                            <span className="shrink-0 text-[#64748B]">{formatFileSize(file.size)}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
              </div>
            </section>
          </div>
        )}

        {previewAttachment && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) setPreviewAttachment(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="attachment-preview-title"
              className="flex h-full max-h-[760px] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-purple-200 bg-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-purple-100 px-4 py-3">
                <h2
                  id="attachment-preview-title"
                  className="min-w-0 truncate text-sm font-semibold text-[#14092A]"
                >
                  {previewAttachment.fileName}
                </h2>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  aria-label="Close attachment preview"
                  className="shrink-0 rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <iframe
                src={getDraftAttachmentUrl(draft.id, previewAttachment.id, true)}
                title={`Preview of ${previewAttachment.fileName}`}
                className="min-h-0 flex-1 border-0 bg-white"
              />
            </section>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
