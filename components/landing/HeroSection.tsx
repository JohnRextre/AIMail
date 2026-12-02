"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Pencil,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";

const INITIAL_SUBJECT =
  "Custom Website & Software Solutions for Your Business";
const INITIAL_BODY =
  "Hi Marco,\n\nWe're reaching out from FSudoLab, a Bulacan-based web and software development team. We help businesses grow online with fast, modern, and easy-to-use websites and systems.\n\nWould you like us to build a custom website or web system for your daily operations?\n\nLet us know if you'd like to discuss your ideas—we'd love to help bring your project to life.\n\nBest,\nFSudoLab Team\nInnovation Conquers Limits";

export function HeroSection() {
  const [isQueued, setIsQueued] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [subject, setSubject] = useState(INITIAL_SUBJECT);
  const [body, setBody] = useState(INITIAL_BODY);

  const handleToggleApprove = () => {
    setIsEditing(false);
    setIsQueued((prev) => !prev);
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-purple-50/80 via-fuchsia-50/30 to-white py-14 sm:py-20 lg:py-24">
      {/* Responsive Pastel Lavender Hero Background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/Pastel%20Lavender%20Ae%20Orbit%20Hero%20Background.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[25%_15%] opacity-85 lg:object-center lg:opacity-100"
      />
      {/* Soft bottom fade so hero blends seamlessly into next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/80 to-transparent"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Copy & CTA */}
          <div className="lg:col-span-6">
            <FadeIn delay={0}>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#5B18E6]/20 bg-[#5B18E6]/5 px-3.5 py-1.5 text-xs font-semibold text-[#5B18E6] sm:text-sm">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Automated AI-Email Outreach • Configurable Daily Batches</span>
              </div>
            </FadeIn>

            <FadeIn delay={100}>
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Automated Email Outreach, Checked by Your Team.
              </h1>
            </FadeIn>

            <FadeIn delay={200}>
              <p className="mt-5 text-base leading-relaxed text-[#475569] sm:text-lg">
                Upload your contact lists, let AI write personalized email
                drafts from your saved settings, check and approve them in one
                step, and send batches automatically on your schedule.
              </p>
            </FadeIn>

            <FadeIn delay={300}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 ease-out hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98] hover:shadow-md hover:shadow-purple-500/25 sm:text-base"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#workflow"
                  className="inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-6 py-3.5 text-sm font-semibold text-[#14092A] shadow-sm transition-all duration-200 ease-out hover:bg-[#FAF8FF] hover:scale-[1.03] active:scale-[0.98] hover:shadow-md sm:text-base"
                >
                  How It Works
                </a>
              </div>
            </FadeIn>
          </div>

          {/* Right Column: Interactive Visual UI Preview Card */}
          <div className="lg:col-span-6">
            <FadeIn delay={200}>
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-md hover:border-purple-200 sm:p-6">
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
                <div className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                    alt="aeMAIL"
                    className="h-5 w-auto rounded object-contain"
                  />
                  <span className="h-3.5 w-px bg-[#E2E8F0]" aria-hidden="true" />
                  <span
                    className={`inline-flex h-2.5 w-2.5 rounded-full ${
                      isQueued ? "bg-emerald-500" : "bg-[#5B18E6]"
                    }`}
                  />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#14092A]">
                    {isQueued
                      ? "Approved & Queued for 1:00 PM"
                      : "PENDING CHECK — AI DRAFT"}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-medium text-[#6D28D9]">
                  <Clock className="h-3.5 w-3.5 text-[#6D28D9]" />
                  30–90s Natural Delay
                </span>
              </div>

              {/* Email Metadata */}
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-baseline gap-2 border-b border-[#E2E8F0]/70 pb-2">
                  <span className="w-16 shrink-0 font-medium text-[#475569]">
                    To:
                  </span>
                  <span className="font-semibold text-[#14092A]">
                    Marco Reyes — Reyes Hardware
                  </span>
                </div>

                <div className="flex items-baseline gap-2 border-b border-[#E2E8F0]/70 pb-2">
                  <span className="w-16 shrink-0 font-medium text-[#475569]">
                    Subject:
                  </span>
                  {isEditing ? (
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      aria-label="Draft subject"
                      className="w-full rounded-lg border border-[#5B18E6]/40 bg-[#FAF8FF] px-2.5 py-1 text-sm font-medium text-[#14092A] focus:border-[#5B18E6] focus:outline-none"
                    />
                  ) : (
                    <span className="font-medium text-[#14092A]">
                      {subject}
                    </span>
                  )}
                </div>
              </div>

              {/* Email Body Snippet */}
              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#FAF8FF] p-4">
                {isEditing ? (
                  <textarea
                    rows={5}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    aria-label="Draft body"
                    className="w-full resize-none rounded-lg border border-[#5B18E6]/40 bg-white p-2.5 text-sm leading-relaxed text-[#475569] focus:border-[#5B18E6] focus:outline-none"
                  />
                ) : (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#475569]">
                    {body}
                  </p>
                )}
              </div>

              {/* Status Banner when Queued */}
              {isQueued && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Approved &amp; Queued for 1:00 PM</span>
                </div>
              )}

              {/* Interactive Action Buttons */}
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (isQueued) setIsQueued(false);
                    setIsEditing((prev) => !prev);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#14092A] transition-all duration-200 ease-out hover:bg-[#FAF8FF] hover:scale-[1.03] active:scale-[0.98] hover:shadow-md"
                >
                  <Pencil className="h-4 w-4 text-[#475569]" />
                  <span>{isEditing ? "Done Editing" : "Edit Draft"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleApprove}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:shadow-md ${
                    isQueued
                      ? "border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm hover:from-[#4C12C7] hover:to-[#891EEB] hover:shadow-purple-500/25"
                  }`}
                >
                  {isQueued ? (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      <span>Approved &amp; Queued for 1:00 PM</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Check &amp; Approve</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  );
}
