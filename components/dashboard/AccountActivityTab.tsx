"use client";

import {
  BookmarkCheck,
  CheckCircle2,
  Clock,
  History,
  KeyRound,
  LogIn,
  LogOut,
  UserRound,
} from "lucide-react";
import type { AccountActivity } from "./types";

interface AccountActivityTabProps {
  activity: AccountActivity[];
}

const activityIcon = (action: string) => {
  if (action.toLowerCase().includes("draft")) return BookmarkCheck;
  if (action.toLowerCase().includes("password")) return KeyRound;
  if (action.toLowerCase().includes("photo") || action.toLowerCase().includes("name")) return UserRound;
  if (action.toLowerCase().includes("signed in")) return LogIn;
  if (action.toLowerCase().includes("signed out")) return LogOut;
  return History;
};

export function AccountActivityTab({ activity }: AccountActivityTabProps) {
  return (
    <section className="rounded-2xl border border-purple-100/80 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[#6D28D9]" />
          <h3 className="text-base font-bold text-[#14092A]">Account events</h3>
        </div>
        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-[#6D28D9]">
          {activity.length} Events
        </span>
      </div>
      <div className="divide-y divide-purple-100 rounded-xl border border-purple-100 bg-[#FAF8FF]">
        {activity.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <p className="text-sm font-semibold text-[#14092A]">
              No account events yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Saved draft, profile, and sign-in activity will appear here.
            </p>
          </div>
        ) : (
          activity.map((event) => {
            const Icon = activityIcon(event.action);
            return (
              <div key={event.id} className="flex items-start gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#14092A]">{event.action}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">{event.detail}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#94A3B8]">
                  <Clock className="h-3 w-3" />{event.time}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
