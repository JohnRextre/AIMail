"use client";

import { CheckCircle2, Clock, History, KeyRound, LogIn, LogOut, UserRound } from "lucide-react";
import type { AccountActivity } from "./SettingsTab";

interface AccountActivityTabProps {
  activity: AccountActivity[];
}

const activityIcon = (action: string) => {
  if (action.toLowerCase().includes("password")) return KeyRound;
  if (action.toLowerCase().includes("photo") || action.toLowerCase().includes("name")) return UserRound;
  if (action.toLowerCase().includes("signed in")) return LogIn;
  if (action.toLowerCase().includes("signed out")) return LogOut;
  return History;
};

export function AccountActivityTab({ activity }: AccountActivityTabProps) {
  return <div className="space-y-5">
    <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6"><div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl" /><div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200">Security history</p><h2 className="mt-1 text-xl font-bold">Account Activity</h2><p className="mt-1 text-sm text-purple-200/80">Review sign-ins and recent changes made to your employee account.</p></div><span className="inline-flex w-fit rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">{activity.length} Events</span></div></div>
    <div className="rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm sm:p-6"><div className="mb-4 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-[#6D28D9]" /><h3 className="text-base font-bold text-[#14092A]">Recent account events</h3></div><div className="divide-y divide-purple-100 rounded-xl border border-purple-100 bg-[#FAF8FF]">{activity.map((event) => { const Icon = activityIcon(event.action); return <div key={event.id} className="flex items-start gap-3 p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><Icon className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-[#14092A]">{event.action}</p><p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">{event.detail}</p></div><span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#94A3B8]"><Clock className="h-3 w-3" />{event.time}</span></div>; })}</div></div>
  </div>;
}
