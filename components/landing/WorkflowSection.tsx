import {
  FileSpreadsheet,
  Sparkles,
  Smartphone,
  Send,
} from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload & Clean CSV",
    description:
      "Upload your contact list. The system checks email formats, removes duplicates, and filters out unsubscribed contacts.",
    icon: FileSpreadsheet,
  },
  {
    step: "02",
    title: "Auto AI Draft Writing",
    description:
      "AI writes personalized subject lines and emails using your saved campaign goal, tone, and instructions.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "One-Step Check & Approve",
    description:
      "Employees review and edit drafts on the Pending Check page, reuse saved emails, and approve them in one click.",
    icon: Smartphone,
  },
  {
    step: "04",
    title: "Scheduled Batch Sending",
    description:
      "Approved emails send automatically in batches (such as 9:00 AM, 1:00 PM, and 4:00 PM) with a 30–90 second delay.",
    icon: Send,
  },
];

export function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="relative overflow-hidden bg-[#0F0722] py-16 text-white sm:py-20"
    >
      {/* Subtle radial purple glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-purple-600/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-purple-400/30 bg-purple-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-purple-300">
              HOW IT WORKS
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Simple 4-Step Outreach Flow
            </h2>
            <p className="mt-3 text-base text-purple-200/75">
              From uploading contacts to scheduled sending, everything stays
              easy to check and control.
            </p>
          </div>
        </FadeIn>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <FadeIn key={item.step} delay={index * 100} className="flex">
                <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-purple-500/20 bg-[#180D33]/90 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-purple-400/50 hover:shadow-lg hover:shadow-purple-900/20">
                  {/* Glowing top purple gradient border */}
                  <div className="h-1 w-full bg-gradient-to-r from-[#5B18E6]/90 to-[#9D2BFF]/90" />
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-purple-400/70">
                        STEP {item.step}
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {item.description}
                    </p>
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
