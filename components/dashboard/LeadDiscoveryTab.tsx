"use client";

import { useState, type FormEvent } from "react";
import {
  Building2,
  ExternalLink,
  Globe2,
  LoaderCircle,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { isSharedBusinessEmail } from "@/lib/lead-discovery";
import type { AISettings, DraftItem } from "./types";

interface LeadDiscoveryTabProps {
  campaignSettings: Pick<
    AISettings,
    "goal" | "tone" | "instructions" | "leadDiscoveryRules"
  >;
  onCreateDraft: (draft: Omit<DraftItem, "id">) => void;
  onOpenCampaignSettings: () => void;
}

interface DiscoveryLead {
  id: string;
  company: string;
  title: string;
  url: string;
  description: string;
  fullDescription: string;
  officialWebsite: boolean;
  opportunity: string;
  subject: string;
  draftBody: string;
  businessEmail: string;
  emailSource: string | null;
}

type SearchStatus = "idle" | "searching" | "complete" | "error";

const INDUSTRIES = [
  "All industries",
  "Food & Beverage",
  "Healthcare",
  "Logistics",
];

export function LeadDiscoveryTab({
  campaignSettings,
  onCreateDraft,
  onOpenCampaignSettings,
}: LeadDiscoveryTabProps) {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState("All industries");
  const [searchStatus, setSearchStatus] = useState<SearchStatus>("idle");
  const [leads, setLeads] = useState<DiscoveryLead[]>([]);
  const [searchError, setSearchError] = useState("");
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLeads([]);
    setSearchError("");
    setSearchStatus("searching");

    try {
      const response = await fetch("/api/leads/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, location, industry, campaignSettings }),
      });
      const data = (await response.json()) as {
        error?: string;
        leads?: Array<Omit<DiscoveryLead, "businessEmail" | "emailSource"> & {
          businessEmail?: string | null;
          emailSource?: string | null;
        }>;
      };

      if (!response.ok) {
        throw new Error(data.error || "Lead search failed. Please try again.");
      }

      setLeads((data.leads ?? []).map((lead) => ({
        ...lead,
        businessEmail: lead.businessEmail ?? "",
        emailSource: lead.emailSource ?? null,
      })));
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

  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  };

  const createDraft = (lead: DiscoveryLead) => {
    onCreateDraft({
      name: `${lead.company} team`,
      email: lead.businessEmail.trim(),
      company: lead.company,
      context: `Found through Exa Search. Verify the business, contact, and claims before sending. Source: ${lead.url}${lead.emailSource ? ` Business inbox source: ${lead.emailSource}` : ""}`,
      subject: lead.subject,
      body: lead.draftBody,
    });
  };

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="border-b border-purple-100 bg-gradient-to-r from-[#14092A] to-[#2A1458] px-5 py-5 text-white sm:px-6">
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
          <label className="text-xs font-semibold text-[#475569]">
            Industry
            <select
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] px-3 text-sm font-normal text-[#14092A] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              {INDUSTRIES.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-purple-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs text-[#64748B]">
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
          <p className="mt-3 flex items-start gap-2 text-xs text-[#64748B]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            Only shared role inboxes matching the result&apos;s website domain are surfaced. Verify the source; drafts still require employee review.
          </p>
          <button type="button" onClick={onOpenCampaignSettings} className="mt-3 text-xs font-semibold text-[#5B18E6] hover:underline">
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

      {searchStatus === "complete" &&
        (leads.length === 0 ? (
          <div className="rounded-2xl border border-purple-100/80 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#14092A]">No public business pages matched those filters.</p>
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
              <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-[#6D28D9]">
                {leads.length} {leads.length === 1 ? "result" : "results"}
              </span>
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
                        aria-expanded={expandedLeadId === lead.id}
                        aria-controls={`lead-details-${lead.id}`}
                        onClick={() => setExpandedLeadId((current) => current === lead.id ? null : lead.id)}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#5B18E6] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        {expandedLeadId === lead.id ? "Hide details" : "View full details"}
                      </button>
                      <button
                        type="button"
                        onClick={() => createDraft(lead)}
                        disabled={!lead.officialWebsite || !isSharedBusinessEmail(lead.businessEmail, lead.url)}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-sm font-semibold text-white transition hover:from-[#4C12C7] hover:to-[#891EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Building2 className="h-4 w-4" />
                        Create draft
                      </button>
                    </div>
                  </div>

                  {expandedLeadId === lead.id && (
                    <div id={`lead-details-${lead.id}`} className="mt-4 grid gap-4 border-t border-purple-100 pt-4 md:grid-cols-2">
                      <div className="space-y-3">
                        <div>
                          <h5 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">Full indexed page text</h5>
                          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#475569]">{lead.fullDescription || lead.description || "No excerpt was available. Review the source website directly."}</p>
                        </div>
                        <a href={lead.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all text-sm font-medium text-[#5B18E6] hover:underline">
                          <ExternalLink className="h-4 w-4 shrink-0" />
                          Open source page
                        </a>
                        <div>
                          <label htmlFor={`business-email-${lead.id}`} className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                            <Mail className="h-3.5 w-3.5 text-[#6D28D9]" />
                            {lead.emailSource
                              ? "Shared inbox found in search result"
                              : lead.officialWebsite
                                ? "Shared business inbox"
                                : "Inbox unavailable until website is verified"}
                          </label>
                          <input
                            id={`business-email-${lead.id}`}
                            type="email"
                            autoComplete="email"
                            value={lead.businessEmail}
                            onChange={(event) => updateLeadEmail(lead.id, event.target.value)}
                            placeholder="Role-based inbox from business website"
                            disabled={!lead.officialWebsite}
                            className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#14092A] placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                          />
                          <p className="mt-1 text-[11px] text-[#64748B]">
                            {!lead.officialWebsite
                              ? "Gemini did not confirm this is the business's own website; email discovery is withheld."
                              : lead.emailSource
                              ? "Found in the indexed result; verify it on the official website before use."
                              : "Enter only a shared inbox listed on the business's official website."}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5">
                        <h5 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">Gemini draft preview</h5>
                        <p className="mt-2 text-sm font-semibold text-[#14092A]">{lead.subject}</p>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#475569]">{lead.draftBody}</p>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
