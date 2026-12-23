"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  AdminAuditEvent,
  AdminBlockedContact,
  AdminTab,
  AdminUserAccount,
} from "../types";

interface AdminOverviewCardsProps {
  users: AdminUserAccount[];
  blockedContacts: AdminBlockedContact[];
  auditEvents: AdminAuditEvent[];
  auditLoading: boolean;
  auditError: string;
  onNavigate: (tab: AdminTab) => void;
  onOpenInvite: () => void;
  onResendInvite: (user: AdminUserAccount) => Promise<void>;
  onCancelInvite: (user: AdminUserAccount) => Promise<void>;
}

function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-[#14092A]">{title}</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function QuickAction({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 items-center gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] px-4 py-3 text-left text-sm font-semibold text-[#14092A] transition hover:-translate-y-0.5 hover:border-purple-300 hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#6D28D9] shadow-sm">
        {icon}
      </span>
      {label}
    </button>
  );
}

export function AdminOverviewCards({
  users,
  blockedContacts,
  auditEvents,
  auditLoading,
  auditError,
  onNavigate,
  onOpenInvite,
  onResendInvite,
  onCancelInvite,
}: AdminOverviewCardsProps) {
  const [pendingAction, setPendingAction] = useState("");
  const [pendingError, setPendingError] = useState("");
  const pendingUsers = users.filter((user) => user.status === "Invite Sent");
  const activeUsers = users.filter((user) => user.status === "Active");
  const disabledUsers = users.filter((user) => user.status === "Disabled");
  const blockedByReason = {
    unsubscribes: blockedContacts.filter(
      (contact) => contact.reason === "Clicked Unsubscribe Link"
    ).length,
    bounces: blockedContacts.filter(
      (contact) => contact.reason === "Bounced / Failed"
    ).length,
    manual: blockedContacts.filter(
      (contact) => contact.reason === "Added Manually"
    ).length,
  };

  const runPendingAction = async (
    action: "resend" | "cancel",
    user: AdminUserAccount
  ) => {
    setPendingAction(`${action}-${user.id}`);
    setPendingError("");
    try {
      if (action === "resend") await onResendInvite(user);
      else await onCancelInvite(user);
    } catch (error) {
      setPendingError(
        error instanceof Error
          ? error.message
          : "Could not update this invitation."
      );
    } finally {
      setPendingAction("");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
          <SectionHeader
            icon={<Mail className="h-4 w-4" />}
            title="Pending Invitations"
            subtitle="Invites waiting for a teammate to accept."
          />
          <div className="mt-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-bold text-[#14092A]">
                {pendingUsers.length}
              </p>
              <p className="text-xs text-[#64748B]">waiting for acceptance</p>
            </div>
            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-100 px-3 py-2 text-xs font-semibold text-[#6D28D9] transition hover:bg-purple-200"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite
            </button>
          </div>
          {pendingError && (
            <p role="alert" className="mt-3 text-xs font-medium text-red-600">
              {pendingError}
            </p>
          )}
          <div className="mt-4 space-y-2">
            {pendingUsers.slice(0, 3).map((user) => (
              <div
                key={user.id}
                className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#14092A]">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {user.email} · {user.role}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-800">
                    Invite Sent
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={pendingAction !== ""}
                    onClick={() => void runPendingAction("resend", user)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {pendingAction === `resend-${user.id}`
                      ? "Sending..."
                      : "Resend"}
                  </button>
                  <button
                    type="button"
                    disabled={pendingAction !== ""}
                    onClick={() => void runPendingAction("cancel", user)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#64748B] disabled:opacity-50"
                  >
                    <X className="h-3 w-3" />
                    Cancel
                  </button>
                </div>
              </div>
            ))}
            {pendingUsers.length === 0 && (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                No pending invitations.
              </div>
            )}
          </div>
          {pendingUsers.length > 3 && (
            <button
              type="button"
              onClick={() => onNavigate("users")}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9]"
            >
              Review all invitations <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </section>

        <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
          <SectionHeader
            icon={<Users className="h-4 w-4" />}
            title="Team Access Summary"
            subtitle="Current account status across the workspace."
          />
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              ["Active", activeUsers.length, "text-emerald-700", "bg-emerald-50"],
              ["Pending", pendingUsers.length, "text-amber-700", "bg-amber-50"],
              ["Disabled", disabledUsers.length, "text-slate-700", "bg-slate-100"],
            ].map(([label, count, textClass, bgClass]) => (
              <div
                key={label}
                className={`rounded-2xl p-3 ${bgClass}`}
              >
                <p className={`text-xl font-bold ${textClass}`}>{count}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                  {label}
                </p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("users")}
            className="mt-5 flex w-full items-center justify-between rounded-2xl border border-purple-100 bg-[#FAF8FF] px-4 py-3 text-sm font-semibold text-[#14092A] transition hover:border-purple-300"
          >
            Open Users &amp; Permissions
            <ArrowRight className="h-4 w-4 text-[#6D28D9]" />
          </button>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
          <SectionHeader
            icon={<Activity className="h-4 w-4" />}
            title="Recent Admin Activity"
            subtitle="The latest account and workspace changes."
          />
          <div className="mt-4 space-y-2">
            {auditLoading && (
              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-[#64748B]">
                Loading activity...
              </p>
            )}
            {!auditLoading && auditError && (
              <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                {auditError}
              </p>
            )}
            {!auditLoading &&
              !auditError &&
              auditEvents.slice(0, 4).map((event) => (
                <div
                  key={event.id}
                  className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14092A]">
                        {event.action}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {event.actorName} · {event.target}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] text-[#64748B]">
                      {event.time}
                    </span>
                  </div>
                </div>
              ))}
            {!auditLoading && !auditError && auditEvents.length === 0 && (
              <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-[#64748B]">
                No admin activity recorded yet.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("auditLog")}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9]"
          >
            View Audit Log <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
          <SectionHeader
            icon={<KeyRound className="h-4 w-4" />}
            title="API & Service Health"
            subtitle="Provider setup and platform connection status."
          />
          <div className="mt-4 space-y-2">
            {[
              {
                label: "AI Draft Writer",
                detail: "Google Gemini / OpenAI",
                status: "Needs setup",
                tone: "amber",
              },
              {
                label: "Email Sender",
                detail: "Resend / SendGrid",
                status: "Needs setup",
                tone: "amber",
              },
              {
                label: "AImail Platform",
                detail: "Supabase authentication & database",
                status: "Connected",
                tone: "emerald",
              },
            ].map((service) => (
              <div
                key={service.label}
                className="flex items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14092A]">
                    {service.label}
                  </p>
                  <p className="truncate text-xs text-[#64748B]">
                    {service.detail}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                    service.tone === "emerald"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {service.status}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("api")}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9]"
          >
            Review API Connections <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
          <SectionHeader
            icon={<Ban className="h-4 w-4" />}
            title="Blocked Contacts Summary"
            subtitle="Addresses protected from future outreach."
          />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Total", blockedContacts.length, "bg-purple-50 text-[#6D28D9]"],
              ["Unsubscribes", blockedByReason.unsubscribes, "bg-amber-50 text-amber-800"],
              ["Bounces", blockedByReason.bounces, "bg-red-50 text-red-700"],
              ["Manual", blockedByReason.manual, "bg-slate-100 text-slate-700"],
            ].map(([label, count, color]) => (
              <div key={label} className={`rounded-2xl p-3 ${color}`}>
                <p className="text-xl font-bold">{count}</p>
                <p className="mt-0.5 text-[10px] font-medium">{label}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("unsubscribed")}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9]"
          >
            Review Blocked Contacts <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
          <SectionHeader
            icon={<ShieldCheck className="h-4 w-4" />}
            title="Security Alerts"
            subtitle="Account access issues that need review."
          />
          {disabledUsers.length > 0 ? (
            <div className="mt-4 space-y-2">
              {disabledUsers.slice(0, 3).map((user) => (
                <div
                  key={user.id}
                  className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-900">
                      Disabled account
                    </p>
                    <p className="truncate text-xs text-amber-800">
                      {user.name} · {user.statusReason || "No reason provided"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              No active security alerts.
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate("users")}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9]"
          >
            Review Team Access <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>

      <section className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
        <SectionHeader
          icon={<Sparkles className="h-4 w-4" />}
          title="Quick Actions"
          subtitle="Common admin tasks in one place."
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction
            label="Invite Member"
            icon={<UserPlus className="h-4 w-4" />}
            onClick={onOpenInvite}
          />
          <QuickAction
            label="Review Team"
            icon={<Users className="h-4 w-4" />}
            onClick={() => onNavigate("users")}
          />
          <QuickAction
            label="Check API Connections"
            icon={<KeyRound className="h-4 w-4" />}
            onClick={() => onNavigate("api")}
          />
          <QuickAction
            label="View Audit Log"
            icon={<Activity className="h-4 w-4" />}
            onClick={() => onNavigate("auditLog")}
          />
        </div>
      </section>
    </div>
  );
}
