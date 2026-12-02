"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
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
  const [aiKey, setAiKey] = useState("AIzaSyD9xK8mPqR4tV2wN7bC1fG5hJ0a9F2");
  const [showAiKey, setShowAiKey] = useState(false);
  const [aiConnected, setAiConnected] = useState(true);

  // Card 2: Email Sending Service
  const [emailProvider, setEmailProvider] = useState("Resend");
  const [emailKey, setEmailKey] = useState("re_live_84kP9mQ2vR7wX3nB6cT1yZ5a9F2");
  const [showEmailKey, setShowEmailKey] = useState(false);
  const [emailConnected, setEmailConnected] = useState(true);

  // Card 3: Sending Domain & Identity
  const [senderName, setSenderName] = useState("FSudoLab Team");
  const [senderEmail, setSenderEmail] = useState("outreach@fsudolab.com");
  const [sendingDomain, setSendingDomain] = useState("fsudolab.com");

  return (
    <div className="space-y-6">
      {/* Dark Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white shadow-lg shadow-purple-950/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex items-center gap-3">
          <KeyRound className="h-5 w-5 text-purple-300" />
          <div>
            <p className="text-sm font-bold">API &amp; Domain Setup</p>
            <p className="text-xs text-purple-300">
              Manage your AI draft writer key, email sending service, and
              verified FSudoLab sender identity.
            </p>
          </div>
        </div>
      </div>

      {/* Top 2 API Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: AI Draft Writer Connection */}
        <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
              <Sparkles className="h-4 w-4 text-[#6D28D9]" />
              AI Draft Writer Connection
            </div>
            {aiConnected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Connected &amp; Ready
              </span>
            )}
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                AI Provider
              </label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                  value={aiKey}
                  onChange={(e) => setAiKey(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-3.5 pr-10 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                onClick={() => {
                  setAiConnected(true);
                  onNotify(`${aiProvider} connection verified — Connected & Ready.`);
                }}
                className="flex-1 rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
              >
                Test Connection
              </button>
              <button
                type="button"
                onClick={() => onNotify(`${aiProvider} API key saved!`)}
                className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Email Sending Service */}
        <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
              <Mail className="h-4 w-4 text-[#6D28D9]" />
              Email Sending Service
            </div>
            {emailConnected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Connected &amp; Ready
              </span>
            )}
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                Email Provider
              </label>
              <select
                value={emailProvider}
                onChange={(e) => setEmailProvider(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                  value={emailKey}
                  onChange={(e) => setEmailKey(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-3.5 pr-10 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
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
                onClick={() => {
                  setEmailConnected(true);
                  onNotify(
                    `${emailProvider} sending service verified — Connected & Ready.`
                  );
                }}
                className="flex-1 rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
              >
                Test Connection
              </button>
              <button
                type="button"
                onClick={() => onNotify(`${emailProvider} API key saved!`)}
                className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Sending Domain & Sender Identity */}
      <div className="rounded-2xl border border-purple-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-100 bg-purple-50/70 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14092A]">
            <Globe className="h-4 w-4 text-[#6D28D9]" />
            Sending Domain &amp; Sender Identity
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              "SPF Verified",
              "DKIM Verified",
              "Unsubscribe Link Active",
            ].map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
              >
                <CheckCircle2 className="h-3 w-3" />
                {badge}
              </span>
            ))}
          </div>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                Sender Name
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                Sender Email
              </label>
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                Sending Domain
              </label>
              <input
                type="text"
                value={sendingDomain}
                onChange={(e) => setSendingDomain(e.target.value)}
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() =>
                onNotify(`Sender identity updated for ${sendingDomain}.`)
              }
              className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
            >
              Save Sender Identity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
