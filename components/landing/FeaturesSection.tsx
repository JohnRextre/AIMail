import { ShieldCheck, BookmarkCheck, Ban, CalendarClock } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";

const SAFEGUARDS = [
  {
    title: "No Unchecked Sending",
    description:
      "Even with AI automation, no email is sent until an employee checks and approves the draft first.",
    icon: ShieldCheck,
  },
  {
    title: "Reusable Saved Drafts",
    description:
      "Save approved emails to your library so the team can copy or import them into future campaigns.",
    icon: BookmarkCheck,
  },
  {
    title: "Auto Bounce & Unsubscribe Updates",
    description:
      "Automatically marks failed deliveries and stops sending to anyone who clicks unsubscribe.",
    icon: Ban,
  },
];

const DISPATCH_WINDOWS = [
  { time: "9:00 AM", label: "Morning Batch" },
  { time: "1:00 PM", label: "Midday Batch" },
  { time: "4:00 PM", label: "Afternoon Batch" },
];

export function FeaturesSection() {
  return (
    <section id="features" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#14092A] sm:text-3xl">
              Smart Controls &amp; Safe Sending
            </h2>
            <p className="mt-3 text-base text-[#475569]">
              Every campaign includes employee checking, natural delays, and
              automatic list updates.
            </p>
          </div>
        </FadeIn>

        {/* 3-Column Feature Highlight Strip */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {SAFEGUARDS.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <FadeIn key={feature.title} delay={index * 100} className="flex">
                <div className="w-full rounded-2xl border border-[#E2E8F0] bg-[#FAF8FF] p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-md hover:border-purple-200">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-[#6D28D9]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-[#14092A]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {feature.description}
                  </p>
                </div>
              </FadeIn>
            );
          })}
        </div>

        {/* Sending Schedule Overview — Dark Midnight Purple Card */}
        <FadeIn delay={200}>
          <div
            id="schedule"
            className="relative mt-12 overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-br from-[#14092A] via-[#1D0D3E] to-[#120726] p-6 shadow-xl shadow-purple-950/15 sm:p-8"
          >
            {/* Subtle ambient glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-purple-500/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-violet-600/10 blur-3xl"
            />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                  <CalendarClock className="h-4 w-4" />
                  <span>CONFIGURABLE SENDING SCHEDULE</span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-white">
                  Flexible Daily Batch Windows
                </h3>
                <p className="mt-1.5 text-sm text-purple-200/80">
                  Control how many contacts to email per batch and how many
                  times a day to send—such as 3 times daily with a 30–90 second
                  delay between messages.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:shrink-0">
                {DISPATCH_WINDOWS.map((slot) => (
                  <div
                    key={slot.time}
                    className="rounded-xl border border-purple-400/25 bg-white/5 px-4 py-3 text-center shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-purple-400/60 hover:bg-white/10 hover:shadow-md"
                  >
                    <div className="text-base font-bold text-purple-300">
                      {slot.time}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-slate-300">
                      {slot.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
