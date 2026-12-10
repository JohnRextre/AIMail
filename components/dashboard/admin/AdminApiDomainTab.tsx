"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Mail,
  Sparkles,
} from "lucide-react";

interface AdminApiDomainTabProps {
  onNotify: (msg: string) => void;
}

export function AdminApiDomainTab({ onNotify }: AdminApiDomainTabProps) {
  // Card 1: AI Draft Writer
  const [aiProvider, setAiProvider] = useState("Google Gemini API");
  const [aiKey, setAiKey] = useState("");
  const [showAiKey, setShowAiKey] = useState(false);

  // Card 2: Email Sending Service
  const [emailProvider, setEmailProvider] = useState("Resend");
  const [emailKey, setEmailKey] = useState("");
  const [showEmailKey, setShowEmailKey] = useState(false);

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-48 w-48 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-purple-200">
              <KeyRound className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-purple-300">
                System integrations
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                API Connections
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-purple-200">
                Manage AI and email provider credentials. Sender identity and
                domain settings are in Owner Settings.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-purple-100">
            <CheckCircle2 className="h-3.5 w-3.5" />
            System Admin
          </span>
        </div>
      </header>

      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          API keys are not saved or verified yet. Secure server-side storage and
          provider checks must be connected before using real credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-[1.6rem] border border-purple-100/80 bg-white shadow-[0_8px_28px_rgba(20,9,42,0.06)]">
          <div className="flex min-h-[72px] items-center justify-between gap-3 border-b border-purple-100 bg-purple-50/60 px-5 py-4">
            <div className="flex items-center gap-3 text-sm font-bold text-[#14092A]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                <Sparkles className="h-4 w-4" />
              </span>
              AI Draft Writer
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              Not configured
            </span>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                AI Provider
              </label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="Google Gemini API">Google Gemini API</option>
                <option value="OpenAI API">OpenAI API</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                API Key
              </label>
              <div className="relative">
                <input
                  type={showAiKey ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter AI provider key"
                  value={aiKey}
                  onChange={(e) => setAiKey(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowAiKey((prev) => !prev)}
                  aria-label={showAiKey ? "Hide API key" : "Show API key"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                >
                  {showAiKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onNotify("Provider connection testing is not configured yet.")
                }
                className="flex-1 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
              >
                Test Connection
              </button>
              <button
                type="button"
                onClick={() =>
                  onNotify(
                    "API key was not saved. Configure secure server-side storage first."
                  )
                }
                className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-purple-100/80 bg-white shadow-[0_8px_28px_rgba(20,9,42,0.06)]">
          <div className="flex min-h-[72px] items-center justify-between gap-3 border-b border-purple-100 bg-purple-50/60 px-5 py-4">
            <div className="flex items-center gap-3 text-sm font-bold text-[#14092A]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                <Mail className="h-4 w-4" />
              </span>
              Email Sending Service
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              Not configured
            </span>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                Email Provider
              </label>
              <select
                value={emailProvider}
                onChange={(e) => setEmailProvider(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="Resend">Resend</option>
                <option value="SendGrid">SendGrid</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                API Key
              </label>
              <div className="relative">
                <input
                  type={showEmailKey ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter email provider key"
                  value={emailKey}
                  onChange={(e) => setEmailKey(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowEmailKey((prev) => !prev)}
                  aria-label={showEmailKey ? "Hide API key" : "Show API key"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                >
                  {showEmailKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onNotify("Provider connection testing is not configured yet.")
                }
                className="flex-1 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
              >
                Test Connection
              </button>
              <button
                type="button"
                onClick={() =>
                  onNotify(
                    "API key was not saved. Configure secure server-side storage first."
                  )
                }
                className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
