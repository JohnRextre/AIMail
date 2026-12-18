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
import type { AISettings, DraftItem } from "./types";
import { OwnerSelect, type OwnerSelectOption } from "./owner/OwnerSelect";

interface LeadDiscoveryTabProps {
  campaignSettings: Pick<
    AISettings,
    "goal" | "tone" | "instructions" | "companyWebsite" | "leadDiscoveryRules"
  >;
  onCreateDraft: (draft: Omit<DraftItem, "id">) => Promise<boolean>;
  onOpenCampaignSettings: () => void;
}

interface LeadCapability { feature: string; evidence: string; }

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
  businessEmail: string;
  contactEmail: string | null;
  emailSource: string | null;
}

type SearchStatus = "idle" | "searching" | "complete" | "error";

const CUSTOM_INDUSTRY = "__custom_industry__";
const INDUSTRY_OPTIONS: OwnerSelectOption<string>[] = [
  ...LEAD_DISCOVERY_INDUSTRIES.map((value) => ({ value, label: value })),
  { value: CUSTOM_INDUSTRY, label: "Other / custom industry" },
];

function getDomain(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

function getLocationHighlight(text: string) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const heading = /^(?:locations?|address|service area|areas served|headquarters)\s*:?\s*(.*)$/i;
  const clean = (value: string) => value.replace(/\s+/g, " ").replace(/^[,:\-–—\s]+|[,;.!?\s]+$/g, "").slice(0, 120);
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(heading);
    if (match) return clean(match[1] || lines[index + 1] || "") || null;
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
  ];
  return signals.flatMap(({ feature, pattern }) => { const match = pattern.exec(text); return match ? [{ feature, evidence: `Indexed source mentions "${match[0]}".` }] : []; });
}

function canUseLeadEmail(lead: DiscoveryLead) { return isValidEmailAddress(lead.businessEmail); }

function LeadDetailsModal({ lead, saving, saved, onClose, onCreateDraft, onEmailChange }: {
  lead: DiscoveryLead; saving: boolean; saved: boolean; onClose: () => void; onCreateDraft: () => void; onEmailChange: (email: string) => void;
}) {
  const modalRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const sourceText = lead.fullDescription || lead.description || "";
  const location = lead.location || getLocationHighlight(sourceText);
  const capabilities = [...getIndexedCapabilities(sourceText), ...lead.observedCapabilities].filter((item, index, all) => all.findIndex((other) => other.feature.toLowerCase() === item.feature.toLowerCase()) === index).slice(0, 4);
  useEffect(() => {
    const oldOverflow = document.body.style.overflow;
    const oldFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
      if (event.key === "Tab") {
        const modal = modalRef.current;
        const items = modal?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled)');
        if (!items?.length) return;
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = oldOverflow; document.removeEventListener("keydown", onKeyDown); oldFocus?.focus(); };
  }, [onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(<div className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm"><section ref={modalRef} role="dialog" aria-modal="true" aria-label={`Lead details: ${lead.company}`} tabIndex={-1} className="owner-portal-dialog flex h-dvh w-full flex-col overflow-hidden bg-white text-[#14092A]">
    <header className="flex items-center justify-between gap-3 bg-[#14092A] p-4 text-white"><div><h2 className="text-lg font-bold">{lead.company}</h2><p className="text-xs">{getDomain(lead.url)} · Exa web result</p></div><div className="flex gap-2"><button type="button" onClick={onCreateDraft} disabled={saving || saved || !lead.officialWebsite || !canUseLeadEmail(lead)}>{saving ? "Saving..." : saved ? "Added to Pending Check" : "Create draft"}</button><button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Close lead details"><X /></button></div></header>
    <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-2"><section className="space-y-3"><h3 className="font-bold">Source details</h3><p>{lead.businessSummary || "Not enough indexed information to summarize this business."}</p><p>{lead.opportunity}</p><a href={lead.url} target="_blank" rel="noopener noreferrer">{getDomain(lead.url)} <ExternalLink className="inline h-4 w-4" /></a><p><MapPin className="inline h-4 w-4" /> {location || "Not identified in indexed text"}</p>{lead.productsServices.length > 0 && <p>Products and services: {lead.productsServices.join(", ")}</p>}{capabilities.map((item) => <p key={item.feature}><strong>{item.feature}</strong>: {item.evidence}</p>)}<details><summary>View full indexed page text <ChevronDown className="inline h-4 w-4" /></summary><p className="whitespace-pre-line">{sourceText || "No excerpt was available."}</p></details><p>Contact: {lead.contactMethods.join(" · ") || "Review the source page."}</p></section><section className="space-y-3"><label>Recipient email<input type="email" value={lead.businessEmail} onChange={(event) => onEmailChange(event.target.value)} disabled={!lead.officialWebsite} /></label><h3>Subject</h3><p>{lead.subject}</p><h3>Gemini draft preview</h3><p className="whitespace-pre-line">{lead.draftBody}</p><p>Verify the claims and recipient before saving.</p></section></div></section></div>, document.body);
}

export function LeadDiscoveryTab({
  campaignSettings,
  onCreateDraft,
  onOpenCampaignSettings,
}: LeadDiscoveryTabProps) {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState(AUTO_DISCOVERY_INDUSTRY);
  const [customIndustry, setCustomIndustry] = useState("");
  const [searchStatus, setSearchStatus] = useState<SearchStatus>("idle");
  const [leads, setLeads] = useState<DiscoveryLead[]>([]);
  const [searchError, setSearchError] = useState("");
  const [searchNotice, setSearchNotice] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [savingLeadId, setSavingLeadId] = useState<string | null>(null);
  const [savedLeadIds, setSavedLeadIds] = useState<string[]>([]);

  const clearResults = () => { setLeads([]); setSearchStatus("idle"); setSearchError(""); setSearchNotice(""); setSelectedLeadId(null); setSavedLeadIds([]); };
  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const selectedIndustry = industry === CUSTOM_INDUSTRY ? customIndustry.trim() : industry;
    setLeads([]); setSelectedLeadId(null); setSavedLeadIds([]); setSearchError(""); setSearchNotice("");
    if (!selectedIndustry) { setSearchError("Enter a custom industry, or choose one of the suggested options."); setSearchStatus("error"); return; }
    setSearchStatus("searching");

    try {
      const response = await fetch("/api/leads/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, location, industry: selectedIndustry, campaignSettings }),
      });
      const data = (await response.json()) as {
        error?: string;
        industryFallback?: boolean;
        aiSelectedIndustry?: string | null;
        leads?: Array<Omit<DiscoveryLead, "businessEmail" | "contactEmail" | "emailSource" | "location" | "contactMethods" | "observedCapabilities" | "businessSummary" | "productsServices"> & {
          businessEmail?: string | null; contactEmail?: string | null; emailSource?: string | null; location?: string | null; contactMethods?: string[] | null; observedCapabilities?: LeadCapability[] | null; businessSummary?: string | null; productsServices?: string[] | null;
        }>;
      };

      if (!response.ok) {
        throw new Error(data.error || "Lead search failed. Please try again.");
      }

      setLeads((data.leads ?? []).map((lead) => ({
        ...lead,
        businessEmail: lead.businessEmail ?? "",
        contactEmail: lead.contactEmail ?? null,
        emailSource: lead.emailSource ?? null,
        location: lead.location ?? null,
        contactMethods: lead.contactMethods ?? [],
        observedCapabilities: lead.observedCapabilities ?? [],
        businessSummary: lead.businessSummary ?? null,
        productsServices: lead.productsServices ?? [],
      })));
      const aiSelectedIndustry = data.aiSelectedIndustry ?? null;
      if (data.industryFallback) {
        const searchedIndustry = industry === AUTO_DISCOVERY_INDUSTRY ? aiSelectedIndustry ?? "the AI-selected industry" : selectedIndustry;
        setSearchNotice(`${industry === AUTO_DISCOVERY_INDUSTRY && aiSelectedIndustry ? `AI chose ${aiSelectedIndustry}. ` : ""}No results matched ${searchedIndustry} on the first search. Results below use a broader search, so verify each business's industry.`);
      } else if (industry === AUTO_DISCOVERY_INDUSTRY) {
        setSearchNotice(aiSelectedIndustry && aiSelectedIndustry !== "All industries" ? `AI chose ${aiSelectedIndustry} based on your search.` : "AI chose a broad search because your search spans multiple industries.");
      } else setSearchNotice("");
      setSearchStatus("complete");
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Lead search failed. Please try again.");
      setSearchStatus("error");
    }
  };

  const updateLeadEmail = (leadId: string, businessEmail: string) => {
    setLeads((previous) =>
      previous.map((lead) => lead.id === leadId ? { ...lead, businessEmail } : lead)
    );
  };

  const createDraft = async (lead: DiscoveryLead) => {
    setSavingLeadId(lead.id);
    try {
      const saved = await onCreateDraft({ name: `${lead.company} team`, email: lead.businessEmail.trim(), company: lead.company, context: `Lead Discovery: Found through Exa Search. Verify the business, contact, and claims before sending. Source: ${lead.url}${lead.emailSource ? ` Contact email source: ${lead.emailSource}` : ""}`, subject: lead.subject, body: lead.draftBody });
      if (saved) setSavedLeadIds((current) => [...current, lead.id]);
    } finally { setSavingLeadId(null); }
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
            <OwnerSelect value={industry} options={INDUSTRY_OPTIONS} onChange={setIndustry} ariaLabel="Industry" containerClassName="mt-1.5 w-full" portalOptions />
            {industry === AUTO_DISCOVERY_INDUSTRY && <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">AI will infer the industry from your search phrase.</p>}
          </div>
          </div>
          {industry === CUSTOM_INDUSTRY && <label className="mt-3 block text-xs font-semibold text-[#475569]">Custom industry<input type="text" required maxLength={80} value={customIndustry} onChange={(event) => setCustomIndustry(event.target.value)} placeholder="e.g. dental clinics or coworking spaces" className="mt-1.5 min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 text-sm" /></label>}

          <div className="mt-4 flex flex-col gap-3 border-t border-purple-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Globe2 className="h-4 w-4 shrink-0 text-[#6D28D9]" />
              Campaign goal, tone, instructions, and AI Rules are applied
            </p>
            <button
              type="submit"
              disabled={searchStatus === "searching"}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white transition hover:from-[#4C12C7] hover:to-[#891EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
            >
              {searchStatus === "searching" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {searchStatus === "searching" ? "Searching the web..." : "Search businesses"}
            </button>
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#64748B]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            Emails are surfaced from websites Gemini confirms as official, including shared inboxes and addresses listed near contact details. Verify the source; drafts still require employee review.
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
              <h3 className="text-sm font-bold text-[#14092A]">Searching the web and analyzing evidence</h3>
              <p className="mt-1 text-xs text-[#64748B]">Exa is finding relevant pages while Gemini prepares summaries. This may take a few seconds.</p>
            </div>
          </div>
        </section>
      )}

      {searchStatus === "error" && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {searchError}
        </div>
      )}

      {searchStatus === "complete" && searchNotice && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">{searchNotice}</p>}

      {searchStatus === "complete" &&
        (leads.length === 0 ? (
          <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#14092A]">{searchNotice ? "No public business pages were found, even after broadening the search." : "No public business pages matched those filters."}</p>
            <p className="mt-1 text-xs text-[#64748B]">Try a different keyword, location, or industry.</p>
          </div>
        ) : (
          <section aria-label="Web search results" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2 px-1">
              <div>
                <h3 className="text-base font-bold text-[#14092A]">Search results</h3>
                <p className="mt-1 text-xs text-[#64748B]">
                  Review each source and its evidence before creating a draft.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-[#6D28D9]">{leads.length} {leads.length === 1 ? "result" : "results"}</span>
                <button type="button" onClick={clearResults} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#5B18E6]"><Trash2 className="h-3.5 w-3.5" />Clear results</button>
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
                        <span className="font-semibold">Evidence-based service fit: </span>
                        {lead.opportunity}
                      </p>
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
                      <button type="button" onClick={() => void createDraft(lead)} disabled={savingLeadId === lead.id || savedLeadIds.includes(lead.id) || !lead.officialWebsite || !canUseLeadEmail(lead)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                        <Building2 className="h-4 w-4" />{savingLeadId === lead.id ? "Saving..." : savedLeadIds.includes(lead.id) ? "Added to Pending Check" : "Create draft"}
                      </button>
                    </div>
                  </div>

                </article>
              ))}
            </div>
          </section>
        ))}
      {selectedLead && <LeadDetailsModal lead={selectedLead} saving={savingLeadId === selectedLead.id} saved={savedLeadIds.includes(selectedLead.id)} onClose={closeLeadDetails} onCreateDraft={() => void createDraft(selectedLead)} onEmailChange={(email) => updateLeadEmail(selectedLead.id, email)} />}
    </div>
  );
}
