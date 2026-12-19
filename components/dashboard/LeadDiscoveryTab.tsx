"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Building2,
  ChevronDown,
  ExternalLink,
  Globe2,
  LoaderCircle,
  MapPin,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AUTO_DISCOVERY_INDUSTRY,
  isValidEmailAddress,
  isSharedBusinessEmail,
  LEAD_DISCOVERY_INDUSTRIES,
} from "@/lib/lead-discovery";
import {
  LEAD_DISCOVERY_RESULT_MARKER,
  type AISettings,
  type DraftItem,
  type LeadDiscoveryResultSnapshot,
} from "./types";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";

interface LeadDiscoveryTabProps {
  campaignSettings: Pick<
    AISettings,
    "goal" | "tone" | "instructions" | "companyWebsite" | "companyPortfolioWebsite" | "leadDiscoveryRules"
  >;
  onCreateDraft: (draft: Omit<DraftItem, "id">) => Promise<boolean>;
  onOpenCampaignSettings: () => void;
  onRecordActivity: (action: string, detail: string) => Promise<void>;
}

interface LeadCapability {
  feature: string;
  evidence: string;
}

interface ContactSocialLink {
  platform: string;
  url: string;
}

interface DiscoveryLead {
  id: string;
  company: string;
  title: string;
  url: string;
  description: string;
  fullDescription: string;
  officialWebsite: boolean;
  businessSummary: string | null;
  productsServices: string[];
  opportunity: string;
  subject: string;
  draftBody: string;
  location: string | null;
  contactMethods: string[];
  observedCapabilities: LeadCapability[];
  workflowEvidence: string;
  businessEmail: string;
  contactEmail: string | null;
  emailSource: string | null;
  phoneNumbers: string[];
  socialLinks: ContactSocialLink[];
  contactInfoSource: string | null;
}

type SearchStatus = "idle" | "searching" | "complete" | "error";

const CUSTOM_INDUSTRY = "__custom_industry__";
const INDUSTRY_OPTIONS: OwnerSelectOption<string>[] = [
  ...LEAD_DISCOVERY_INDUSTRIES.map((value) => ({ value, label: value })),
  { value: CUSTOM_INDUSTRY, label: "Other / custom industry" },
];

function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function getLocationHighlight(text: string) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const heading = /^(?:locations?|address|service area|areas served|headquarters)\s*:?\s*(.*)$/i;
  const clean = (value: string) =>
    value.replace(/\s+/g, " ").replace(/^[,:\-–—\s]+|[,;.!?\s]+$/g, "").slice(0, 120);

  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(heading);
    if (!match) continue;
    if (match[1]) return clean(match[1]);
    if (lines[index + 1]) return clean(lines[index + 1]);
  }

  const inline = text.match(/\b(?:based in|located in|serving)\s+([^.!?|\n]{3,100})/i);
  return inline ? clean(inline[1]) : null;
}

function getIndexedCapabilities(text: string): LeadCapability[] {
  const signals: Array<{ feature: string; pattern: RegExp }> = [
    { feature: "Online ordering", pattern: /\b(?:order now|order online|online order(?:ing)?|place an order)\b/i },
    { feature: "Online booking", pattern: /\b(?:book online|online booking|book now|schedule online)\b/i },
    { feature: "Reservations", pattern: /\b(?:make a reservation|reservations?|reserve a table)\b/i },
    { feature: "E-commerce", pattern: /\b(?:add to cart|shopping cart|shop online|online checkout)\b/i },
    { feature: "Online menu", pattern: /\b(?:online menu|digital menu|view (?:our )?menu)\b/i },
  ];

  return signals.flatMap(({ feature, pattern }) => {
    const match = pattern.exec(text);
    return match
      ? [{ feature, evidence: `Indexed source mentions "${match[0]}".` }]
      : [];
  });
}

function canUseLeadEmail(lead: DiscoveryLead) {
  return isValidEmailAddress(lead.businessEmail);
}

function LeadDetailsModal({
  lead,
  saving,
  saved,
  onClose,
  onCreateDraft,
  onEmailChange,
}: {
  lead: DiscoveryLead;
  saving: boolean;
  saved: boolean;
  onClose: () => void;
  onCreateDraft: () => void;
  onEmailChange: (email: string) => void;
}) {
  const modalRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const sourceText = lead.fullDescription || lead.description || "";
  const hasContactSection = /\bcontact(?:\s+us)?\b/i.test(sourceText);
  const isDetectedContactEmail =
    Boolean(lead.contactEmail) &&
    lead.businessEmail.trim().toLowerCase() === lead.contactEmail?.toLowerCase();
  const isSharedInbox = isSharedBusinessEmail(lead.businessEmail, lead.url);
  const isEmailFromContactPage = Boolean(lead.emailSource && lead.emailSource !== lead.url);
  const isManualEmail =
    Boolean(lead.businessEmail.trim()) && !isDetectedContactEmail && !isSharedInbox;
  const location = lead.location || getLocationHighlight(sourceText);
  const observedCapabilities = [
    ...getIndexedCapabilities(sourceText),
    ...lead.observedCapabilities,
  ].filter((capability, index, all) =>
    all.findIndex((candidate) =>
      candidate.feature.trim().toLowerCase() === capability.feature.trim().toLowerCase()
    ) === index
  ).slice(0, 4);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const modal = modalRef.current;
      const focusable = modal?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (!modal || !focusable?.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm">
      <section
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`lead-details-title-${lead.id}`}
        tabIndex={-1}
        className="owner-portal-dialog flex h-dvh w-full flex-col overflow-hidden border-0 bg-white text-[#14092A] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-4 py-4 text-white sm:px-7 sm:py-5">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-purple-200">
              Lead research details
            </p>
            <h2
              id={`lead-details-title-${lead.id}`}
              className="mt-1 truncate text-lg font-bold sm:text-2xl"
            >
              {lead.company}
            </h2>
            <p className="mt-1 truncate text-xs text-purple-200/80 sm:text-sm">
              {getDomain(lead.url)} · Exa web result
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onCreateDraft}
              disabled={
                saving ||
                saved ||
                !lead.officialWebsite ||
                !canUseLeadEmail(lead)
              }
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3 py-2 text-xs font-semibold text-white transition hover:from-[#4C12C7] hover:to-[#891EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
            >
              <Building2 className="h-4 w-4" />
              {saving ? "Saving..." : saved ? "Added to Pending Check" : "Create draft"}
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close lead details"
              className="rounded-xl p-2 text-purple-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-3 sm:p-5 lg:grid-cols-2 lg:overflow-hidden">
          <section className="flex min-h-[45dvh] flex-col overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm lg:min-h-0">
            <div className="shrink-0 border-b border-purple-100 bg-purple-50/70 px-4 py-3 sm:px-5">
              <h3 className="text-sm font-bold text-[#14092A]">Source details</h3>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Review the indexed evidence before creating a draft.
              </p>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#4C1D95]">
                  AI business summary
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#14092A]">
                  {lead.businessSummary || "Not enough indexed information to summarize this business."}
                </p>
              </div>
              <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#4C1D95]">
                  Potential service opportunity
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#14092A]">{lead.opportunity}</p>
                {lead.workflowEvidence && (
                  <p className="mt-2 border-l-2 border-purple-300 pl-2 text-xs leading-relaxed text-[#475569]">
                    Source evidence: “{lead.workflowEvidence}”
                  </p>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#4C1D95]">
                    <Globe2 className="h-3.5 w-3.5" />
                    Website
                  </p>
                  <a
                    href={lead.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block break-all text-sm font-semibold text-[#5B18E6] hover:underline"
                  >
                    {getDomain(lead.url)}
                  </a>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {lead.officialWebsite ? "Confirmed as official" : "Official status not confirmed"}
                  </p>
                </div>
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#4C1D95]">
                    <Mail className="h-3.5 w-3.5" />
                    Contact
                  </p>
                  <div className="mt-1.5 space-y-1.5 text-sm font-semibold text-[#14092A]">
                    {lead.businessEmail && (
                      <p className="flex items-start gap-1.5 break-all">
                        <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                        <a href={`mailto:${lead.businessEmail}`} className="hover:text-[#5B18E6] hover:underline">
                          {lead.businessEmail}
                        </a>
                      </p>
                    )}
                    {lead.phoneNumbers.map((phone) => (
                      <p key={phone} className="flex items-start gap-1.5">
                        <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:text-[#5B18E6] hover:underline">
                          {phone}
                        </a>
                      </p>
                    ))}
                    {lead.socialLinks.map((link) => (
                      <p key={link.url} className="flex items-start gap-1.5 break-all">
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#5B18E6] hover:underline"
                        >
                          {link.platform}
                        </a>
                      </p>
                    ))}
                    {lead.contactMethods.map((method, index) => (
                      <p key={`${method}-${index}`} className="text-xs font-medium text-[#475569]">
                        {method}
                      </p>
                    ))}
                    {!lead.businessEmail &&
                      !lead.phoneNumbers.length &&
                      !lead.socialLinks.length &&
                      !lead.contactMethods.length && (
                        <p className="text-xs font-medium text-[#64748B]">
                          {hasContactSection
                            ? "Contact section found; review the source page."
                              : "No email, phone, or social link found in the checked website text."}
                        </p>
                      )}
                    {lead.contactInfoSource && (
                      <a
                        href={lead.contactInfoSource}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs font-medium text-[#5B18E6] hover:underline"
                      >
                        View contact source
                      </a>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#4C1D95]">
                    <MapPin className="h-3.5 w-3.5" />
                    Location
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#14092A]">
                    {location || "Not identified in indexed text"}
                  </p>
                </div>
              </div>
              {lead.productsServices.length > 0 && (
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#4C1D95]">
                    Products and services
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {lead.productsServices.map((item, index) => (
                      <li
                        key={`${item}-${index}`}
                        className="rounded-full border border-purple-200 bg-white px-2.5 py-1 text-xs font-medium text-[#14092A]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {observedCapabilities.length > 0 && (
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#4C1D95]">
                    Existing digital features
                  </p>
                  <ul className="mt-2 space-y-2">
                    {observedCapabilities.map((capability, index) => (
                      <li key={`${capability.feature}-${index}`}>
                        <p className="text-sm font-semibold text-[#14092A]">{capability.feature}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">{capability.evidence}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 break-all text-sm font-medium text-[#5B18E6] hover:underline"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                Open source page
              </a>
              <details className="group rounded-xl border border-purple-100 bg-purple-50/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 text-sm font-semibold text-[#4C1D95]">
                  View full indexed page text
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="whitespace-pre-line break-words border-t border-purple-100 px-3.5 py-3 text-sm leading-relaxed text-[#475569]">
                  {sourceText || "No excerpt was available. Review the source website directly."}
                </p>
              </details>
              <div>
                <label htmlFor={`business-email-${lead.id}`} className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                  <Mail className="h-3.5 w-3.5 text-[#4C1D95]" />
                  {isDetectedContactEmail
                    ? isEmailFromContactPage
                      ? "Contact email found on official contact page"
                      : "Contact email found in indexed result"
                    : isSharedInbox
                      ? isEmailFromContactPage
                        ? "Shared inbox found on official contact page"
                        : "Shared inbox found in indexed result"
                      : isManualEmail
                        ? "Manually entered recipient"
                        : lead.officialWebsite
                          ? "Business contact email"
                          : "Inbox unavailable until website is verified"}
                </label>
                <input
                  id={`business-email-${lead.id}`}
                  type="email"
                  autoComplete="email"
                  value={lead.businessEmail}
                  onChange={(event) => onEmailChange(event.target.value)}
                  placeholder="Add recipient email"
                  disabled={!lead.officialWebsite}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <p className="mt-1 text-[11px] text-[#64748B]">
                  {!lead.officialWebsite
                    ? "Gemini did not confirm this is the business's own website; email discovery is withheld."
                    : isDetectedContactEmail
                      ? `Found near contact information on the official ${isEmailFromContactPage ? "contact page" : "indexed page"}; verify it before use.`
                      : lead.emailSource && isSharedInbox
                        ? `Found on the official ${isEmailFromContactPage ? "contact page" : "indexed page"}; verify it before use.`
                        : isManualEmail
                          ? "Manually entered; confirm this is the intended recipient before saving."
                          : "Enter an address listed on the official website, or add one yourself."}
                </p>
              </div>
            </div>
          </section>

          <section className="flex min-h-[45dvh] flex-col overflow-hidden rounded-2xl border-2 border-purple-200 bg-[#FAF8FF] shadow-lg shadow-purple-500/10 lg:min-h-0">
            <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#5B18E6] to-[#8B35D6] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Sparkles className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">Gemini draft preview</h3>
                  <p className="mt-0.5 text-[11px] text-purple-100">Review before adding to Pending Check</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                AI draft
              </span>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              <div className="rounded-xl border border-purple-200 bg-white px-4 py-3 shadow-sm">
                <label
                  htmlFor={`draft-recipient-${lead.id}`}
                  className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9333EA]"
                >
                  To:
                </label>
                <input
                  id={`draft-recipient-${lead.id}`}
                  aria-label="Draft recipient"
                  type="email"
                  autoComplete="email"
                  value={lead.businessEmail}
                  onChange={(event) => onEmailChange(event.target.value)}
                  placeholder="Add recipient email"
                  disabled={!lead.officialWebsite}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div className="rounded-xl border border-purple-200 bg-white p-4 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9333EA]">
                  Subject
                </p>
                <p className="mt-1.5 text-base font-bold leading-snug text-[#14092A]">
                  {lead.subject}
                </p>
              </div>
              <div className="rounded-xl border border-purple-200 border-l-4 border-l-[#8B5CF6] bg-white p-4 shadow-sm sm:p-5">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9333EA]">
                  Message
                </p>
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#475569]">
                  {lead.draftBody}
                </p>
              </div>
              <p className="rounded-lg bg-purple-50 px-3 py-2 text-xs leading-relaxed text-[#4C1D95]">
                AI-generated suggestion based on the indexed source. Verify the claims and recipient before saving.
              </p>
            </div>
          </section>
        </div>
      </section>
    </div>,
    document.body
  );
}

export function LeadDiscoveryTab({
  campaignSettings,
  onCreateDraft,
  onOpenCampaignSettings,
  onRecordActivity,
}: LeadDiscoveryTabProps) {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState(AUTO_DISCOVERY_INDUSTRY);
  const [customIndustry, setCustomIndustry] = useState("");
  const [searchStatus, setSearchStatus] = useState<SearchStatus>("idle");
  const [searchMode, setSearchMode] = useState<"manual" | "ai">("manual");
  const [leads, setLeads] = useState<DiscoveryLead[]>([]);
  const [searchError, setSearchError] = useState("");
  const [searchNotice, setSearchNotice] = useState("");
  const [contactLookupWarning, setContactLookupWarning] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [savingLeadId, setSavingLeadId] = useState<string | null>(null);
  const [savedLeadIds, setSavedLeadIds] = useState<string[]>([]);

  const clearResults = () => {
    setLeads([]);
    setSearchStatus("idle");
    setSearchError("");
    setSearchNotice("");
    setContactLookupWarning("");
    setSelectedLeadId(null);
    setSavedLeadIds([]);
  };

  const runSearch = async (letAiChoose: boolean) => {
    const selectedIndustry = industry === CUSTOM_INDUSTRY
      ? customIndustry.trim()
      : industry;
    setLeads([]);
    setSelectedLeadId(null);
    setSavedLeadIds([]);
    setSearchError("");
    setSearchNotice("");
    setContactLookupWarning("");
    if (!selectedIndustry) {
      setSearchError("Enter a custom industry, or choose one of the suggested options.");
      setSearchStatus("error");
      return;
    }
    if (!letAiChoose && !keyword.trim()) {
      setSearchError("Enter a business type or opportunity, or let AI choose one for you.");
      setSearchStatus("error");
      return;
    }
    setSearchMode(letAiChoose ? "ai" : "manual");
    setSearchStatus("searching");
    let searchActivityRecorded = false;
    const recordSearchActivity = (
      succeeded: boolean,
      details: {
        query?: string | null;
        searchIndustry?: string | null;
        resultCount?: number;
        retryFrom?: string | null;
      },
      errorMessage?: string
    ) => {
      searchActivityRecorded = true;
      const mode = letAiChoose ? "AI" : "manual";
      const query = details.query || (letAiChoose ? "AI-selected opportunity" : keyword.trim());
      const activityDetails = [
        `Query: ${query}`,
        `Industry: ${details.searchIndustry || selectedIndustry}`,
        `Location: ${location.trim() || "Philippines (default)"}`,
        succeeded
          ? `${details.resultCount ?? 0} result${details.resultCount === 1 ? "" : "s"}`
          : `Search failed${errorMessage ? `: ${errorMessage}` : ""}`,
        details.retryFrom ? `Retried after "${details.retryFrom}"` : "",
      ].filter(Boolean).join(" · ");
      void onRecordActivity(
        `Lead Discovery search${succeeded ? "" : " failed"} (${mode})`,
        activityDetails
      );
    };

    try {
      const response = await fetch("/api/leads/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword: letAiChoose ? "" : keyword,
          location,
          industry: selectedIndustry,
          campaignSettings,
          letAiChoose,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        industryFallback?: boolean;
        aiSelectedIndustry?: string | null;
        aiGeneratedKeyword?: string | null;
        aiRetryFromKeyword?: string | null;
        contactLookupWarning?: string | null;
        leads?: Array<Omit<
          DiscoveryLead,
          | "businessEmail"
          | "contactEmail"
          | "emailSource"
          | "location"
          | "contactMethods"
          | "observedCapabilities"
          | "workflowEvidence"
          | "phoneNumbers"
          | "socialLinks"
          | "contactInfoSource"
          | "businessSummary"
          | "productsServices"
        > & {
          businessEmail?: string | null;
          contactEmail?: string | null;
          emailSource?: string | null;
          location?: string | null;
          contactMethods?: string[] | null;
          observedCapabilities?: LeadCapability[] | null;
          workflowEvidence?: string | null;
          phoneNumbers?: string[] | null;
          socialLinks?: ContactSocialLink[] | null;
          contactInfoSource?: string | null;
          businessSummary?: string | null;
          productsServices?: string[] | null;
        }>;
      };

      if (!response.ok) {
        throw new Error(data.error || "Lead search failed. Please try again.");
      }
      recordSearchActivity(true, {
        query: data.aiGeneratedKeyword ?? keyword.trim(),
        searchIndustry: data.aiSelectedIndustry ?? selectedIndustry,
        resultCount: data.leads?.length ?? 0,
        retryFrom: data.aiRetryFromKeyword,
      });

      setLeads((data.leads ?? []).map((lead) => ({
        ...lead,
        businessEmail: lead.businessEmail ?? "",
        contactEmail: lead.contactEmail ?? null,
        emailSource: lead.emailSource ?? null,
        location: lead.location ?? null,
        contactMethods: lead.contactMethods ?? [],
        observedCapabilities: lead.observedCapabilities ?? [],
        workflowEvidence: lead.workflowEvidence ?? "",
        phoneNumbers: lead.phoneNumbers ?? [],
        socialLinks: lead.socialLinks ?? [],
        contactInfoSource: lead.contactInfoSource ?? null,
        businessSummary: lead.businessSummary ?? null,
        productsServices: lead.productsServices ?? [],
      })));
      setContactLookupWarning(data.contactLookupWarning ?? "");
      const aiSelectedIndustry = data.aiSelectedIndustry ?? null;
      const aiGeneratedKeyword = data.aiGeneratedKeyword ?? null;
      const aiRetryFromKeyword = data.aiRetryFromKeyword ?? null;
      if (aiGeneratedKeyword) setKeyword(aiGeneratedKeyword);
      if (data.industryFallback) {
        const searchedIndustry = industry === AUTO_DISCOVERY_INDUSTRY
          ? aiSelectedIndustry ?? "the AI-selected industry"
          : selectedIndustry;
        const selectionNotice = aiRetryFromKeyword && aiGeneratedKeyword
          ? `No promising businesses for "${aiRetryFromKeyword}", so AI tried "${aiGeneratedKeyword}"${aiSelectedIndustry ? ` in ${aiSelectedIndustry}` : ""}. `
          : aiGeneratedKeyword
          ? `AI chose "${aiGeneratedKeyword}"${aiSelectedIndustry ? ` in ${aiSelectedIndustry}` : ` in ${selectedIndustry}`}. `
          : industry === AUTO_DISCOVERY_INDUSTRY && aiSelectedIndustry
            ? `AI chose ${aiSelectedIndustry}. `
            : "";
        setSearchNotice(
          `${selectionNotice}No public pages matched ${searchedIndustry} in the industry-focused search, so the search was broadened.${letAiChoose ? " AI includes only businesses with source-verified missing or specifically limited online workflows." : " Verify each business's industry."}`
        );
      } else if (aiGeneratedKeyword) {
        const selectedIndustryNotice = aiSelectedIndustry && aiSelectedIndustry !== "All industries"
          ? ` in ${aiSelectedIndustry}`
          : industry !== AUTO_DISCOVERY_INDUSTRY && selectedIndustry !== "All industries"
            ? ` in ${selectedIndustry}`
            : "";
        setSearchNotice(
          `${aiRetryFromKeyword
            ? `No promising businesses were found for "${aiRetryFromKeyword}", so AI tried "${aiGeneratedKeyword}"${selectedIndustryNotice}.`
            : `AI chose "${aiGeneratedKeyword}"${selectedIndustryNotice}.`} AI includes only businesses with a source-verified missing or specifically limited workflow; functional or unclear workflows are excluded.`
        );
      } else if (industry === AUTO_DISCOVERY_INDUSTRY) {
        setSearchNotice(
          aiSelectedIndustry && aiSelectedIndustry !== "All industries"
            ? `AI chose ${aiSelectedIndustry} based on your search.`
            : "AI chose a broad search because your search spans multiple industries."
        );
      } else {
        setSearchNotice("");
      }
      setSearchStatus("complete");
    } catch (error) {
      if (!searchActivityRecorded) {
        recordSearchActivity(
          false,
          { query: letAiChoose ? null : keyword.trim() },
          error instanceof Error ? error.message : "Lead search failed."
        );
      }
      setSearchError(error instanceof Error ? error.message : "Lead search failed. Please try again.");
      setSearchStatus("error");
    }
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runSearch(false);
  };

  const handleAiChooseAndSearch = () => {
    void runSearch(true);
  };

  const updateLeadEmail = (leadId: string, businessEmail: string) => {
    setLeads((previous) =>
      previous.map((lead) => lead.id === leadId ? { ...lead, businessEmail } : lead)
    );
  };

  const createDraft = async (lead: DiscoveryLead) => {
    setSavingLeadId(lead.id);
    try {
      const resultSnapshot: LeadDiscoveryResultSnapshot = {
        company: lead.company,
        title: lead.title,
        sourceUrl: lead.url,
        officialWebsite: lead.officialWebsite,
        businessSummary: lead.businessSummary,
        productsServices: lead.productsServices,
        opportunity: lead.opportunity,
        location: lead.location,
        contactMethods: lead.contactMethods,
        businessEmail: lead.businessEmail.trim(),
        contactEmail: lead.contactEmail,
        emailSource: lead.emailSource,
        phoneNumbers: lead.phoneNumbers,
        socialLinks: lead.socialLinks,
        contactInfoSource: lead.contactInfoSource,
        observedCapabilities: lead.observedCapabilities,
        workflowEvidence: lead.workflowEvidence,
        sourceText: lead.fullDescription,
      };
      const saved = await onCreateDraft({
        name: `${lead.company} team`,
        email: lead.businessEmail.trim(),
        company: lead.company,
        context: [
          "Lead Discovery: Found through Exa Search. Verify the business, contact, and claims before sending.",
          `Source: ${lead.url}`,
          lead.emailSource ? `Contact email source: ${lead.emailSource}` : "",
          `${LEAD_DISCOVERY_RESULT_MARKER}${JSON.stringify(resultSnapshot)}`,
        ].filter(Boolean).join("\n"),
        subject: lead.subject,
        body: lead.draftBody,
      });
      if (saved) setSavedLeadIds((current) => [...current, lead.id]);
    } finally {
      setSavingLeadId(null);
    }
  };

  const selectedLead = leads.find((lead) => lead.id === selectedLeadId) ?? null;
  const closeLeadDetails = useCallback(() => setSelectedLeadId(null), []);

  return (
    <div className="space-y-5">
      <section className="relative overflow-visible rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="rounded-t-2xl border-b border-purple-100 bg-gradient-to-r from-[#14092A] to-[#2A1458] px-5 py-5 text-white sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-purple-200">Live web research</p>
              <h2 className="mt-1 text-xl font-bold">Find businesses that may need a better system</h2>
              <p className="mt-1 text-sm text-purple-100/80">Exa searches the web; Gemini reviews the source evidence and prepares a draft.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-purple-100">
              <Sparkles className="h-3.5 w-3.5" />
              Exa Search <span aria-hidden="true">+</span> Gemini
            </span>
          </div>
        </div>

        <form onSubmit={handleSearch} className="p-4 sm:p-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[#14092A]">Search the web</h3>
            <p className="mt-1 text-xs text-[#64748B]">Use a business type or service area. Results include links and evidence to review.</p>
          </div>

          <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_0.85fr]">
          <label className="text-xs font-semibold text-[#475569]">
            Business or opportunity
            <input
              type="search"
              required
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="e.g. clinics with no online booking"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 text-sm font-normal text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </label>
          <label className="text-xs font-semibold text-[#475569]">
            Location
            <input
              type="search"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="e.g. Bulacan or Malolos"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 text-sm font-normal text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </label>
          <div>
            <label className="block text-xs font-semibold text-[#475569]">Industry</label>
            <OwnerSelect
              value={industry}
              options={INDUSTRY_OPTIONS}
              onChange={setIndustry}
              ariaLabel="Industry"
              containerClassName="mt-1.5 w-full"
              portalOptions
            />
            {industry === AUTO_DISCOVERY_INDUSTRY && (
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                AI will infer the industry from your search phrase.
              </p>
            )}
          </div>
          </div>
          {industry === CUSTOM_INDUSTRY && (
            <label className="mt-3 block text-xs font-semibold text-[#475569]">
              Custom industry
              <input
                type="text"
                required
                maxLength={80}
                value={customIndustry}
                onChange={(event) => setCustomIndustry(event.target.value)}
                placeholder="e.g. dental clinics or coworking spaces"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 text-sm font-normal text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </label>
          )}

          <div className="mt-4 space-y-3 border-t border-purple-100 pt-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-purple-100 bg-purple-50/60 px-3.5 py-3">
              <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
              <div>
                <p className="text-xs font-semibold text-[#14092A]">Campaign preferences are applied</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#64748B]">
                  Goal, tone, instructions, and AI Rules guide the results. Location defaults to the Philippines, and every draft still needs review.
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={handleAiChooseAndSearch}
                disabled={searchStatus === "searching"}
                className="group flex min-h-[76px] w-full items-center gap-3 rounded-xl border border-purple-200 bg-white px-4 py-3 text-left transition-colors hover:border-[#6D28D9] hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#4C1D95] transition-colors group-hover:bg-purple-200">
                  {searchStatus === "searching" && searchMode === "ai"
                    ? <LoaderCircle className="h-4 w-4 animate-spin" />
                    : <Sparkles className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[#14092A]">
                    {searchStatus === "searching" && searchMode === "ai"
                      ? "AI is searching for you..."
                      : "Let AI search for you"}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-[#64748B]">
                    Short searches for plausible businesses; retries once if none appear.
                  </span>
                </span>
              </button>
              <button
                type="submit"
                disabled={searchStatus === "searching"}
                className="group flex min-h-[76px] w-full items-center gap-3 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#8527DC] px-4 py-3 text-left text-white shadow-sm shadow-purple-900/20 transition hover:from-[#4C12C7] hover:to-[#711FC4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  {searchStatus === "searching" && searchMode === "manual"
                    ? <LoaderCircle className="h-4 w-4 animate-spin" />
                    : <Search className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">
                    {searchStatus === "searching" && searchMode === "manual"
                      ? "Searching the web..."
                      : "Search businesses"}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-purple-100">
                    Use your business or opportunity phrase.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#64748B]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            Emails are checked on indexed pages and official contact pages when needed. Verify the source; drafts still require employee review.
          </p>
          <button type="button" onClick={onOpenCampaignSettings} className="mt-4 text-xs font-semibold text-[#5B18E6] hover:underline">
            Edit Campaign &amp; AI Setup rules
          </button>
        </form>
      </section>

      {searchStatus === "searching" && (
        <section
          aria-live="polite"
          aria-busy="true"
          className="rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex items-center gap-3">
            <LoaderCircle className="h-5 w-5 animate-spin text-[#6D28D9]" />
            <div>
              <h3 className="text-sm font-bold text-[#14092A]">
                {searchMode === "ai"
                  ? "AI is searching for relevant businesses"
                  : "Searching the web and analyzing evidence"}
              </h3>
              <p className="mt-1 text-xs text-[#64748B]">
                {searchMode === "ai"
                  ? "Gemini picks a short business-and-service search from your campaign settings. It includes only source-verified missing or limited workflows and tries one other segment if none qualify."
                  : "Exa is finding relevant pages and checking official contact pages for public emails when needed. Gemini is reviewing the evidence."}
              </p>
            </div>
          </div>
        </section>
      )}

      {searchStatus === "error" && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {searchError}
        </div>
      )}

      {searchStatus === "complete" && searchNotice && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
          {searchNotice}
        </p>
      )}
      {searchStatus === "complete" && contactLookupWarning && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
          {contactLookupWarning}
        </p>
      )}

      {searchStatus === "complete" &&
        (leads.length === 0 ? (
          <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#14092A]">
              {searchMode === "ai"
                ? "No businesses appeared in the AI search."
                : searchNotice
                ? "No public business pages were found, even after broadening the search."
                : "No public business pages matched those filters."}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {searchMode === "ai"
                ? "AI tried one other business segment, but neither search had a source-verified workflow gap. Try a different location or industry, or use Search businesses with your own phrase."
                : "Try a different keyword, location, or industry."}
            </p>
          </div>
        ) : (
          <section aria-label="Web search results" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2 px-1">
              <div>
                <h3 className="text-base font-bold text-[#14092A]">Search results</h3>
                <p className="mt-1 text-xs text-[#64748B]">
                  {searchMode === "ai"
                    ? "AI selected these businesses based on a source-verified missing or specifically limited online workflow. Review the quote and source before contacting."
                    : "Review each source and its evidence before creating a draft."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-[#6D28D9]">
                  {leads.length} {leads.length === 1 ? "result" : "results"}
                </span>
                <button
                  type="button"
                  onClick={clearResults}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#5B18E6] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear results
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {leads.map((lead) => (
                <article
                  key={lead.id}
                  className="rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm transition hover:border-purple-200 sm:p-5"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                        <Globe2 className="h-3.5 w-3.5 text-[#6D28D9]" />
                        {getDomain(lead.url)}
                        <span aria-hidden="true">·</span>
                        Exa web result
                      </p>
                      <h4 className="mt-1 text-base font-bold text-[#14092A]">{lead.company}</h4>
                      <a href={lead.url} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-sm font-medium text-[#5B18E6] hover:underline">
                        {lead.title}
                      </a>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#475569]">{lead.description || "No page excerpt was provided. Open the source to review it."}</p>
                      <p className="mt-3 rounded-lg bg-purple-50 px-3 py-2 text-sm leading-relaxed text-[#4C12C7]">
                        <span className="font-semibold">AI&apos;s outreach idea: </span>
                        {lead.opportunity}
                      </p>
                      {lead.workflowEvidence && (
                        <p className="mt-2 border-l-2 border-purple-300 pl-2 text-xs leading-relaxed text-[#475569]">
                          Source evidence: “{lead.workflowEvidence}”
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-row gap-2 md:flex-col">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#5B18E6] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        View full details
                      </button>
                      <button
                        type="button"
                        onClick={() => void createDraft(lead)}
                        disabled={
                          savingLeadId === lead.id ||
                          savedLeadIds.includes(lead.id) ||
                          !lead.officialWebsite ||
                          !canUseLeadEmail(lead)
                        }
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-sm font-semibold text-white transition hover:from-[#4C12C7] hover:to-[#891EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Building2 className="h-4 w-4" />
                        {savingLeadId === lead.id
                          ? "Saving..."
                          : savedLeadIds.includes(lead.id)
                            ? "Added to Pending Check"
                            : "Create draft"}
                      </button>
                    </div>
                  </div>

                </article>
              ))}
            </div>
          </section>
        ))}
      {selectedLead && (
        <LeadDetailsModal
          lead={selectedLead}
          saving={savingLeadId === selectedLead.id}
          saved={savedLeadIds.includes(selectedLead.id)}
          onClose={closeLeadDetails}
          onCreateDraft={() => void createDraft(selectedLead)}
          onEmailChange={(email) => updateLeadEmail(selectedLead.id, email)}
        />
      )}
    </div>
  );
}
