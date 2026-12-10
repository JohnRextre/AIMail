"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Menu,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  UserX,
  X,
} from "lucide-react";

interface SampleDraft {
  name: string;
  email: string;
  company: string;
  subject: string;
  body: string;
}

const SAMPLE_DRAFTS: SampleDraft[] = [
  {
    name: "Marco Reyes",
    email: "marco@reyeshardware.ph",
    company: "Reyes Hardware",
    subject: "Custom Website & Inventory System for Reyes Hardware",
    body: "Hi Marco,\n\nWe're reaching out from FSudoLab in Bulacan. We help local hardware stores like Reyes Hardware grow online with fast websites and easy inventory tools.\n\nWould you be open to a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team",
  },
  {
    name: "Angela Cruz",
    email: "angela@bulacandental.ph",
    company: "Bulacan Dental Care",
    subject: "Online Patient Booking for Bulacan Dental Care",
    body: "Hi Angela,\n\nWe noticed Bulacan Dental Care is growing fast in Malolos. Our team at FSudoLab builds simple patient booking websites that cut down manual scheduling.\n\nCan we share a quick demo with you this week?\n\nBest,\nFSudoLab Team",
  },
  {
    name: "Paolo Santos",
    email: "paolo@santoslogistics.ph",
    company: "Santos Logistics",
    subject: "Simple Delivery Tracking Portal for Santos Logistics",
    body: "Hi Paolo,\n\nWe're FSudoLab, a Bulacan software team. We help local delivery companies like Santos Logistics track orders and update customers in real time.\n\nWould you like to see how it works in a short call?\n\nBest,\nFSudoLab Team",
  },
];

const NAV_LINKS = [
  { label: "Workflow", href: "#workflow" },
  { label: "Features", href: "#features" },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload & Clean List",
    description:
      "Drop in your contact list and let AIMail remove duplicate emails and unsubscribed addresses right away.",
    icon: FileSpreadsheet,
  },
  {
    step: "02",
    title: "AI Draft Writing",
    description:
      "AI writes a personal subject line and message for each contact using your saved campaign notes and tone.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Check & Approve",
    description:
      "Your team reads, edits, or approves drafts in one step. Nothing is ever sent without a person checking it first.",
    icon: CheckCircle2,
  },
  {
    step: "04",
    title: "Batch Sending",
    description:
      "Approved emails go out in calm daily batches with natural 30–90 second gaps between each send.",
    icon: Send,
  },
];

const FEATURE_CARDS = [
  {
    title: "No Unchecked Sending",
    description:
      "Every AI draft waits in Pending Check until a team member reviews and approves it.",
    icon: ShieldCheck,
    delay: 0 as const,
  },
  {
    title: "Reusable Saved Emails",
    description:
      "Save your best-performing emails to your library so the team can reuse them anytime.",
    icon: BookmarkCheck,
    delay: 100 as const,
  },
  {
    title: "Auto Bounce & Unsubscribe Updates",
    description:
      "Bounced or unsubscribed addresses are filtered out right away so you never email them again.",
    icon: UserX,
    delay: 200 as const,
  },
];

const BATCH_WINDOWS = [
  { time: "9:00 AM", label: "Morning Batch", note: "Fresh start for replies" },
  { time: "1:00 PM", label: "Afternoon Batch", note: "Midday follow-ups" },
  { time: "4:00 PM", label: "Late Afternoon Batch", note: "End-of-day wrap-up" },
];

function BrandLogo({
  tone = "light",
  size = "md",
}: {
  tone?: "light" | "dark";
  size?: "sm" | "md";
}) {
  const textSize = size === "sm" ? "text-base" : "text-xl sm:text-2xl";
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-extrabold tracking-tight ${textSize}`}
    >
      <span className={tone === "dark" ? "text-white" : "text-[#14092A]"}>
        AI
        <span
          className={
            tone === "dark"
              ? "bg-gradient-to-r from-[#C4B5FD] to-[#E879F9] bg-clip-text text-transparent"
              : "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent"
          }
        >
          Mail
        </span>
      </span>
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
      />
    </span>
  );
}

function useTypewriter(subject: string, body: string, replayKey: number) {
  const currentKey = `${subject}::${body}::${replayKey}`;
  const [state, setState] = useState({
    key: currentKey,
    subjectIndex: 0,
    bodyIndex: 0,
  });

  const subjectIndex = state.key === currentKey ? state.subjectIndex : 0;
  const bodyIndex = state.key === currentKey ? state.bodyIndex : 0;

  useEffect(() => {
    if (subjectIndex < subject.length) {
      const timer = setTimeout(() => {
        setState({
          key: currentKey,
          subjectIndex: subjectIndex + 1,
          bodyIndex,
        });
      }, 24);
      return () => clearTimeout(timer);
    }

    if (bodyIndex < body.length) {
      const timer = setTimeout(() => {
        setState({
          key: currentKey,
          subjectIndex,
          bodyIndex: Math.min(body.length, bodyIndex + 2),
        });
      }, 14);
      return () => clearTimeout(timer);
    }
  }, [currentKey, subject, body, subjectIndex, bodyIndex]);

  const typedSubject = subject.slice(0, subjectIndex);
  const typedBody = body.slice(0, bodyIndex);
  const isDone = subjectIndex >= subject.length && bodyIndex >= body.length;
  const isTyping = !isDone;

  return {
    typedSubject,
    typedBody,
    typingSubject: subjectIndex < subject.length,
    typingBody: subjectIndex >= subject.length && bodyIndex < body.length,
    isTyping,
    isDone,
  };
}

const DELAY_CLASS: Record<0 | 100 | 200 | 300, string> = {
  0: "delay-0",
  100: "delay-100",
  200: "delay-200",
  300: "delay-300",
};

function ScrollReveal({
  children,
  delay = 0,
  variant = "fade-up",
  className = "",
}: {
  children: ReactNode;
  delay?: 0 | 100 | 200 | 300;
  variant?: "fade-up" | "scale-up";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenClass =
    variant === "scale-up"
      ? "opacity-0 scale-95"
      : "opacity-0 translate-y-8";
  const shownClass =
    variant === "scale-up"
      ? "opacity-100 scale-100"
      : "opacity-100 translate-y-0";

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${DELAY_CLASS[delay]} ${
        visible ? shownClass : hiddenClass
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [heroMounted, setHeroMounted] = useState(false);

  const [draftIndex, setDraftIndex] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [approved, setApproved] = useState(false);

  const draftCardRef = useRef<HTMLDivElement | null>(null);
  const workflowViewportRef = useRef<HTMLDivElement | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [carouselCardWidth, setCarouselCardWidth] = useState(640);
  const [carouselStepPx, setCarouselStepPx] = useState(672);

  const activeDraft = SAMPLE_DRAFTS[draftIndex];
  const {
    typedSubject,
    typedBody,
    typingSubject,
    typingBody,
    isTyping,
    isDone,
  } = useTypewriter(activeDraft.subject, activeDraft.body, replayKey);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setHeroMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const card = draftCardRef.current;
    if (!card) return;

    let hasBeenVisible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          if (hasBeenVisible) {
            setApproved(false);
            setReplayKey((key) => key + 1);
          }
          hasBeenVisible = true;
        } else if (hasBeenVisible) {
          hasBeenVisible = false;
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStepIndex((current) => (current + 1) % WORKFLOW_STEPS.length);
    }, 4300);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const viewport = workflowViewportRef.current;
    if (!viewport) return;

    const measureCarousel = () => {
      const width = viewport.clientWidth;
      const cardWidth = width < 768 ? Math.max(280, width - 32) : Math.min(width * 0.62, 680);
      setCarouselCardWidth(cardWidth);
      setCarouselStepPx(cardWidth + (width < 768 ? 0 : 32));
    };

    measureCarousel();
    const observer = new ResizeObserver(measureCarousel);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const handleWorkflowStepClick = (index: number) => {
    setActiveStepIndex(index);
  };

  const handleCheckAndApprove = () => {
    if (!isDone || approved) return;
    setApproved(true);
    setTimeout(() => {
      setApproved(false);
      setDraftIndex((prev) => (prev + 1) % SAMPLE_DRAFTS.length);
      setReplayKey((k) => k + 1);
    }, 1600);
  };

  const handleReplay = () => {
    setApproved(false);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#FAF8FF] text-[#14092A]">
      {/* 1. Responsive Navbar with Mobile Drawer */}
      <header className="sticky top-0 z-50 w-full border-b border-purple-200/70 bg-[#FAF8FF]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="AIMail Home"
            className="flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B18E6]"
          >
            <BrandLogo tone="light" size="md" />
          </Link>

          {/* Desktop Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#475569] transition-colors hover:text-[#5B18E6]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Sign In */}
          <div className="hidden items-center md:flex">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:scale-[1.03] hover:from-[#4C12C7] hover:to-[#891EEB] hover:shadow-md hover:shadow-purple-500/25 active:scale-[0.98]"
            >
              Sign In
            </Link>
          </div>

          {/* Mobile Sign In Pill + Hamburger Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs"
            >
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex items-center justify-center rounded-xl border border-purple-200 p-2 text-[#14092A] transition-colors hover:bg-[#FAF8FF]"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        <div
          className={`overflow-hidden border-t border-purple-100 bg-white transition-all duration-300 md:hidden ${
            mobileOpen ? "max-h-64 opacity-100" : "max-h-0 border-t-0 opacity-0"
          }`}
        >
          <nav
            aria-label="Mobile Navigation"
            className="flex flex-col space-y-1 px-4 py-3"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#14092A] transition-colors hover:bg-[#FAF8FF] hover:text-[#5B18E6]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero Section with Fixed-Height AI Typewriter Draft Preview */}
        <section className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-[radial-gradient(circle_at_8%_18%,rgba(196,181,253,0.28),transparent_25%),linear-gradient(135deg,#FAF8FF_0%,#FFFFFF_55%,#F5F3FF_100%)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-purple-400/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl"
          />

          <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-16 lg:px-8">
            {/* Left Column */}
            <div
              className={`space-y-6 transition-all duration-700 ease-out lg:col-span-6 ${
                heroMounted
                  ? "translate-y-0 opacity-100"
                  : "translate-y-4 opacity-0"
              }`}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-xs font-semibold text-[#6D28D9]">
                <Sparkles className="h-3.5 w-3.5" />
                AI Drafts &bull; Checked by Your Team &bull; Daily Batches
              </span>

              <h1 className="text-3xl font-bold tracking-tight text-[#14092A] sm:text-5xl sm:leading-[1.12]">
                Personalized Emails,{" "}
                <span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">
                  Written by AI and Checked by Your Team.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
                Upload your contacts, let AI write tailored drafts from your
                saved notes, have an employee check and approve each one, then
                send them from your company email in calm daily batches.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition-all duration-200 hover:scale-[1.02] hover:from-[#4C12C7] hover:to-[#891EEB] active:scale-[0.98] sm:w-auto"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#workflow"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-purple-200 bg-white px-6 py-3.5 text-sm font-semibold text-[#14092A] shadow-xs transition-colors hover:border-[#6D28D9] hover:bg-[#FAF8FF] sm:w-auto"
                >
                  How It Works
                </a>
              </div>
            </div>

            {/* Right Column: Fixed-Height AI Typewriter Draft Card */}
            <div
              ref={draftCardRef}
              className={`transition-all delay-150 duration-700 ease-out lg:col-span-6 ${
                heroMounted
                  ? "translate-y-0 opacity-100"
                  : "translate-y-4 opacity-0"
              }`}
            >
              <div className="min-h-[420px] overflow-visible rounded-2xl border border-purple-200/80 bg-white shadow-xl shadow-purple-950/10 sm:min-h-[440px]">
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-4 py-3 text-white sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo tone="dark" size="sm" />
                    <span className="text-xs font-medium text-purple-200">
                      Draft {draftIndex + 1} of {SAMPLE_DRAFTS.length}
                    </span>
                  </div>

                  {approved ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approved &amp; Queued for 1:00 PM Batch!
                    </span>
                  ) : isTyping ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/25 px-2.5 py-1 text-[11px] font-semibold text-purple-200 animate-pulse">
                      <Sparkles className="h-3 w-3" />
                      AI Writing...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                      PENDING CHECK &mdash; AI DRAFT
                    </span>
                  )}
                </div>

                {/* Recipient Info */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-100 bg-[#FAF8FF] px-4 py-2.5 text-xs sm:px-5">
                  <div className="min-w-0">
                    <div>
                      <span className="font-semibold text-[#475569]">From: </span>
                      <span className="font-bold text-[#14092A]">hello@fsudolab.com</span>
                    </div>
                    <span className="font-semibold text-[#475569]">To: </span>
                    <span className="font-bold text-[#14092A]">
                      {activeDraft.name}
                    </span>{" "}
                    <span className="text-[#475569]">
                      &lt;{activeDraft.email}&gt;
                    </span>
                  </div>
                  <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                    {activeDraft.company}
                  </span>
                </div>

                {/* Fixed-Height Typewriter Preview Box */}
                <div className="min-h-[340px] space-y-3 overflow-visible p-4 sm:min-h-[360px] sm:p-5">
                  <div className="rounded-xl border border-purple-100 bg-[#FAF8FF]/70 px-3.5 py-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                      Subject
                    </span>
                    <p className="mt-0.5 min-h-[20px] text-sm font-bold text-[#14092A]">
                      {typedSubject}
                      {typingSubject && (
                        <span className="ml-0.5 inline-block animate-pulse font-normal text-[#6D28D9]">
                          |
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="whitespace-pre-line text-xs leading-relaxed text-[#475569] sm:text-sm">
                    {typedBody}
                    {typingBody && (
                      <span className="ml-0.5 inline-block animate-pulse font-semibold text-[#6D28D9]">
                        |
                      </span>
                    )}
                  </div>
                </div>

                {/* Interactive Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-purple-100 bg-[#FAF8FF]/60 px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    onClick={handleReplay}
                    title="Replay"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-[#6D28D9] hover:text-[#6D28D9]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Replay</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCheckAndApprove}
                    disabled={!isDone || approved}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-all duration-200 hover:from-[#4C12C7] hover:to-[#891EEB] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {approved ? "Approved & Queued!" : "Check & Approve"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Dark Midnight Purple Section — Scroll-Driven "How AIMail Works" */}
        <section
          id="workflow"
          className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-[#14092A] py-12 text-white sm:py-16"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 top-12 h-64 w-64 rounded-full bg-purple-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 bottom-12 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-3xl"
          />

          <div className="relative w-full px-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-5xl flex-col items-center">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-block rounded-full border border-purple-400/30 bg-purple-500/20 px-3.5 py-1 text-xs font-semibold text-purple-200">
                  Step-by-Step
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  How AIMail Works
                </h2>
                <p className="mt-3 text-sm text-purple-200/80 sm:text-base">
                  Four simple steps from contact list to scheduled daily sending.
                </p>
              </div>
            </ScrollReveal>

            <div ref={workflowViewportRef} className="relative mx-auto mt-7 h-[370px] w-full max-w-6xl overflow-hidden sm:mt-9 sm:h-[410px]">
              <div
                className="absolute left-1/2 top-1/2 flex items-center gap-0 md:gap-8"
                style={{
                  width: `${carouselCardWidth}px`,
                  transform: `translate3d(-${carouselCardWidth / 2 + activeStepIndex * carouselStepPx}px, -50%, 0)`,
                }}
              >
              {WORKFLOW_STEPS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeStepIndex;

                return (
                  <article
                    key={item.step}
                    aria-hidden={!isActive}
                    className={`flex shrink-0 flex-col rounded-3xl border p-6 transition-all duration-700 ease-out sm:p-8 ${isActive ? "z-20 border-purple-300/80 bg-[#2A2041] opacity-100 shadow-[0_0_60px_rgba(147,51,234,0.42)]" : "z-10 border-purple-300/20 bg-[#1D1630] opacity-45 max-md:invisible max-md:pointer-events-none md:scale-[0.86]"}`}
                    style={{ width: `${carouselCardWidth}px` }}
                  >
                    <>
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-purple-500/25 px-3 py-1 text-xs font-bold text-purple-200">{item.step}</span>
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-white shadow-lg shadow-purple-950/30"><Icon className="h-5 w-5" /></span>
                        </div>
                        <h3 className="mt-6 text-2xl font-bold text-white sm:text-3xl">{item.title}</h3>
                        <p className="mt-3 text-sm leading-relaxed text-purple-200/80 sm:text-lg">{item.description}</p>
                        <div className="mt-4 rounded-2xl border border-purple-300/15 bg-[#14092A]/45 px-4 py-3">
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300/70">Example</p>
                          <p className="mt-1 text-xs text-purple-100/75">{idx === 0 ? "Clean contacts ready for a thoughtful campaign." : idx === 1 ? "AI draft prepared from your campaign notes." : idx === 2 ? "An employee checks and approves this draft." : "Approved emails enter the next daily batch."}</p>
                        </div>
                    </>
                  </article>
                );
              })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 sm:gap-3">
              {WORKFLOW_STEPS.map((item, idx) => (
                <button key={item.step} type="button" onClick={() => handleWorkflowStepClick(idx)} aria-label={`Go to step ${item.step}`} className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${activeStepIndex === idx ? "border-purple-300 bg-purple-500/30 text-white" : "border-purple-400/20 text-purple-200/60 hover:border-purple-300/60 hover:text-white"}`}>{item.step}</button>
              ))}
            </div>
            <div className="mx-auto mt-4 h-px w-full max-w-2xl bg-gradient-to-r from-transparent via-purple-300/60 to-transparent">
              <div className="h-1 -translate-y-1 rounded-full bg-gradient-to-r from-[#9D2BFF] to-[#C084FC] transition-all duration-700" style={{ width: `${Math.max(8, (activeStepIndex / (WORKFLOW_STEPS.length - 1)) * 100)}%` }} />
            </div>
            <div aria-hidden="true" className="mx-auto mt-8 flex w-full max-w-md items-center gap-2 opacity-70">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-purple-400/50" />
              <span className="workflow-signal-dot h-1.5 w-1.5 rounded-full bg-purple-300" />
              <span className="workflow-signal-dot workflow-signal-dot-delay h-1.5 w-1.5 rounded-full bg-fuchsia-300" />
              <span className="workflow-signal-dot workflow-signal-dot-delay-2 h-1.5 w-1.5 rounded-full bg-violet-300" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-purple-400/50" />
            </div>
            </div>
          </div>
        </section>

        {/* 4. Smart Controls & Safe Sending Feature Cards */}
        <section id="features" className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-[radial-gradient(circle_at_88%_12%,rgba(196,181,253,0.42),transparent_24%),linear-gradient(135deg,#F5F3FF_0%,#FAF8FF_48%,#EEF2FF_100%)] py-16 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#C4B5FD]/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[-5rem] left-1/2 h-56 w-56 -translate-x-1/2 rounded-full border border-purple-300/30 motion-orbit" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-16 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#9D2BFF] shadow-[0_0_24px_8px_rgba(157,43,255,0.32)] motion-dot" />
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-block rounded-full border border-purple-200 bg-white px-3.5 py-1 text-xs font-semibold text-[#6D28D9]">
                  Built for Safe Outreach
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#14092A] sm:text-4xl">
                  Smart Controls &amp; Safe Sending
                </h2>
                <p className="mt-3 text-sm text-[#475569] sm:text-base">
                  Everything your team needs to send personal emails without
                  mistakes or spammy blasts.
                </p>
              </div>
            </ScrollReveal>

            <div className="relative mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <ScrollReveal key={card.title} delay={card.delay}>
                    <div className="group flex h-full flex-col rounded-3xl border border-white/80 bg-white/85 p-6 shadow-[0_18px_45px_rgba(76,29,149,0.08)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-purple-300 hover:bg-white hover:shadow-[0_24px_55px_rgba(76,29,149,0.16)]">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-100 to-violet-200 text-[#6D28D9] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-4 text-base font-bold text-[#14092A]">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                        {card.description}
                      </p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Dark Purple "Flexible Daily Batch Windows" Banner */}
        <section id="schedule" className="hidden">
          <div aria-hidden="true" className="pointer-events-none absolute right-[-8rem] top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-purple-300/20 blur-3xl" />
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="scale-up">
              <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-6 text-white shadow-xl shadow-purple-950/15 sm:p-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-purple-500/20 blur-3xl"
                />

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/20 px-3 py-1 text-xs font-semibold text-purple-200">
                      <Clock className="h-3.5 w-3.5" />
                      30–90s Natural Delay Between Sends
                    </span>
                    <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                      Flexible Daily Batch Windows
                    </h2>
                    <p className="mt-2 text-sm text-purple-200/80 sm:text-base">
                      Approved emails are spaced out naturally across your
                      daily sending windows so your domain stays healthy.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-[460px] lg:shrink-0">
                    {BATCH_WINDOWS.map((win, idx) => (
                      <ScrollReveal key={win.time} delay={idx === 0 ? 0 : idx === 1 ? 100 : 200}>
                      <div
                        className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur-xs"
                      >
                        <p className="text-lg font-bold text-white">
                          {win.time}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-purple-200">
                          {win.label}
                        </p>
                        <p className="mt-1 text-[11px] text-purple-200/70">
                          {win.note}
                        </p>
                      </div>
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      {/* 6. Footer */}
      <footer className="mt-auto border-t border-purple-200 bg-gradient-to-r from-[#EDE9FE] via-[#F3E8FF] to-[#E9D5FF] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <Link href="/" aria-label="AIMail Home" className="flex items-center">
            <BrandLogo tone="light" size="md" />
          </Link>

          <p className="text-sm font-medium text-[#4C1D95]">
            AIMail &mdash; Email Outreach System &bull; FSudoLab &copy; 2026
          </p>
        </div>
      </footer>

      <style jsx>{`
        @keyframes orbitDrift {
          0%, 100% { transform: translateX(-50%) rotate(0deg) scale(0.92); opacity: 0.35; }
          50% { transform: translateX(-50%) rotate(180deg) scale(1.08); opacity: 0.8; }
        }

        @keyframes dotFloat {
          0%, 100% { transform: translate(-50%, 0); opacity: 0.45; }
          50% { transform: translate(-50%, -18px); opacity: 1; }
        }

        .motion-orbit { animation: orbitDrift 8s ease-in-out infinite; }
        .motion-dot { animation: dotFloat 3.5s ease-in-out infinite; }

        @keyframes workflowSignal {
          0%, 100% { transform: translateY(0) scale(0.7); opacity: 0.35; }
          50% { transform: translateY(-5px) scale(1.25); opacity: 1; }
        }

        .workflow-signal-dot { animation: workflowSignal 2.4s ease-in-out infinite; }
        .workflow-signal-dot-delay { animation-delay: 0.35s; }
        .workflow-signal-dot-delay-2 { animation-delay: 0.7s; }

        @media (prefers-reduced-motion: reduce) {
          .motion-orbit, .motion-dot, .workflow-signal-dot { animation: none; }
        }
      `}</style>

    </div>
  );
}
