"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Pencil,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
  UserRoundMinus,
  UserRoundCheck,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import { OwnerSelect, type OwnerSelectOption } from "../owner/OwnerSelect";
import type { AdminUserAccount, AdminUserRole, AdminUserStatus } from "../types";
import { sendTeamInvite } from "@/lib/supabase/invites";

type RoleFilter = "All" | AdminUserRole;

const ROLE_FILTERS: RoleFilter[] = ["All", "Employee", "Owner", "System Admin"];
const SHOW_OPTIONS: OwnerSelectOption<number>[] = [5, 10, 20].map((count) => ({
  value: count,
  label: `Show ${count}`,
}));

const ROLE_BADGES: Record<AdminUserRole, string> = {
  Employee: "bg-purple-100 text-[#6D28D9]",
  Owner: "bg-indigo-100 text-indigo-700",
  "System Admin": "bg-slate-200 text-slate-800",
};

const STATUS_BADGES: Record<AdminUserStatus, string> = {
  Active: "bg-emerald-100 text-emerald-700",
  "Invite Sent": "bg-amber-100 text-amber-700",
  Disabled: "bg-slate-100 text-slate-500",
};

const DEFAULT_ACCESS_SUMMARY: Record<AdminUserRole, string> = {
  Employee: "Upload CSV, check drafts, save emails, send batches",
  Owner: "View all campaigns, sending logs, and team reports",
  "System Admin": "Manage sending rules, users, API keys, and blocked list",
};

function AccountStatusModal({ user, onClose, onSave }: { user: AdminUserAccount; onClose: () => void; onSave: (status: AdminUserStatus, reason: string) => void }) {
  const currentStatus: AdminUserStatus = user.status === "Active" ? "Active" : "Disabled";
  const [status, setStatus] = useState<AdminUserStatus>(currentStatus);
  const [reason, setReason] = useState("");
  const isUnchangedActive = currentStatus === "Active" && status === "Active";
  return typeof document !== "undefined" ? createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"><button type="button" aria-label="Close status dialog" onClick={onClose} className="absolute inset-0 h-full w-full" /><section className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl"><header className="border-b border-purple-100 bg-purple-50/70 px-5 py-4"><h2 className="text-sm font-bold text-[#14092A]">Update Account Status</h2><p className="mt-1 text-xs text-[#64748B]">{user.name} · {user.email}</p></header><div className="space-y-4 p-5"><label className="block text-xs font-semibold text-[#14092A]">Account Status<select value={status} onChange={(event) => setStatus(event.target.value as AdminUserStatus)} className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"><option value="Active">Active</option><option value="Disabled">Inactive</option></select></label><label className="block text-xs font-semibold text-[#14092A]">Reason<textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} placeholder="Why are you changing this account's status?" className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#6D28D9]" /></label>{isUnchangedActive && <p className="text-xs text-[#64748B]">This account is already active.</p>}<div className="flex gap-2 pt-1"><button type="button" onClick={onClose} className="flex-1 rounded-xl border border-purple-200 py-2.5 text-xs font-semibold text-[#475569]">Cancel</button><button type="button" disabled={isUnchangedActive || !reason.trim()} onClick={() => onSave(status, reason.trim())} className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Save Status</button></div></div></section></div>, document.body) : null;
}

interface UserModalProps {
  initialUser: AdminUserAccount | null;
  onClose: () => void;
  onSave: (payload: Omit<AdminUserAccount, "id">, editId?: string) => void;
}

function UserAccountModal({ initialUser, onClose, onSave }: UserModalProps) {
  const initialNames = initialUser?.name.split(" ") ?? [];
  const [firstName, setFirstName] = useState(initialNames.slice(0, -1).join(" "));
  const [lastName, setLastName] = useState(initialNames.at(-1) ?? "");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [role, setRole] = useState<AdminUserRole>(initialUser?.role ?? "Employee");
  const status: AdminUserStatus = initialUser?.status ?? "Invite Sent";
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const unchanged = !!initialUser && firstName === (initialNames.slice(0, -1).join(" ")) && lastName === (initialNames.at(-1) ?? "") && email === initialUser.email && role === initialUser.role;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError("Please enter the first name, last name, and work email.");
      return;
    }
    const payload = {
      name: `${firstName.trim()} ${lastName.trim()}`.trim(),
      email: email.trim(),
      role,
      accessSummary: DEFAULT_ACCESS_SUMMARY[role],
      status,
    };
    if (!initialUser) {
      setSending(true);
      setError("");
      try {
        await sendTeamInvite({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role,
        });
      } catch (inviteError) {
        setSending(false);
        setError(inviteError instanceof Error ? inviteError.message : "Could not send the invite.");
        return;
      }
      setSending(false);
    }
    onSave(payload, initialUser?.id);
  };

  return typeof document !== "undefined" ? createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <button type="button" aria-label="Close invite dialog" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <div className="owner-portal-dialog relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
          <h3 className="text-sm font-bold text-[#14092A]">
            {initialUser ? "Edit Team Member" : "Invite Member"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-100 hover:text-[#14092A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-[#14092A]">First Name<input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="e.g., Fernando" className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm font-normal placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20" /></label><label className="text-xs font-semibold text-[#14092A]">Last Name<input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="e.g., Dela Cruz" className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm font-normal placeholder:text-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20" /></label></div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              Work Email
            </label>
            <input
              type="email"
              placeholder="name@fsudolab.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              Role
            </label>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as AdminUserRole)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              <option value="Employee">Employee</option>
              <option value="Owner">Owner</option>
            </select>
          </div>
          <p className="-mt-2 text-xs leading-relaxed text-[#64748B]">{initialUser ? (role === "Employee" ? "Sets up campaigns, checks and approves AI drafts, and manages saved emails and contacts." : "Monitors overall campaign progress, send queues, logs, and unsubscribes on mobile or desktop.") : "They receive an email link and choose their own password. Name, email, and role are set here."}</p>
          <label className="block text-xs font-semibold text-[#14092A]">Company<input value="FSudoLab" readOnly className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-purple-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-[#64748B]" /></label>


          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-purple-200 bg-white py-2.5 text-xs font-semibold text-[#475569] hover:bg-purple-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending || (!!initialUser && unchanged)}
              className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-600/20 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
          {sending ? "Sending..." : initialUser ? "Save Changes" : "Send Invite"}
            </button>
          </div>
        </form>
      </div>
    </div>, document.body) : null;
}

export function AdminUserInviteDialog({
    onClose,
    onSave,
}: {
    onClose: () => void;
    onSave: (payload: Omit<AdminUserAccount, "id">) => void;
}) {
    return (
      <UserAccountModal
        initialUser={null}
        onClose={onClose}
        onSave={(payload) => {
          onSave(payload);
          onClose();
        }}
      />
    );
}

interface AdminUsersTabProps {
  users: AdminUserAccount[];
  onSaveUser: (payload: Omit<AdminUserAccount, "id">, editId?: string) => void;
  onToggleUserStatus: (id: string) => void;
  onRemoveUser?: (id: string) => void;
  openInviteOnMount?: boolean;
  onInitialInviteHandled?: () => void;
  ownerView?: boolean;
}

export function AdminUsersTab({
  users,
  onSaveUser,
  onToggleUserStatus,
  onRemoveUser,
  openInviteOnMount = false,
  onInitialInviteHandled,
  ownerView = false,
}: AdminUsersTabProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(openInviteOnMount);
  const [editingUser, setEditingUser] = useState<AdminUserAccount | null>(null);
  const [actionMenu, setActionMenu] = useState<{ user: AdminUserAccount; top: number; left: number; openUp: boolean } | null>(null);
  const [statusUser, setStatusUser] = useState<AdminUserAccount | null>(null);
  const [removeUser, setRemoveUser] = useState<AdminUserAccount | null>(null);
  const [removeConfirmation, setRemoveConfirmation] = useState("");
  const [inviteNotice, setInviteNotice] = useState("");


  const query = search.trim().toLowerCase();
  const filtered = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query);
    const matchRole = roleFilter === "All" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);
  const countForRole = (role: RoleFilter) =>
    role === "All" ? users.length : users.filter((user) => user.role === role).length;

  return (
    <div className="w-full space-y-5">
      {ownerView ? (
        <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                  Owner workspace
                </p>
                <h2 className="mt-1 text-lg font-bold sm:text-xl">
                  Team &amp; Invites
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                  Invite teammates and manage their workspace access.
                </p>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:ml-auto">
              <Users className="h-3.5 w-3.5 text-purple-200" />
              {users.length} team members
            </span>
          </div>
        </header>
      ) : (
        <header className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl"
          />
          <div className="relative flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20">
              <Users className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                  Admin workspace
                </p>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2 py-1 text-[10px] font-semibold text-white sm:px-3 sm:py-1.5 sm:text-xs">
                  <Users className="h-3.5 w-3.5 text-purple-200" />
                  {users.length} team members
                </span>
              </div>
              <h2 className="text-lg font-bold sm:text-xl">
                Users &amp; Permissions
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-purple-200 sm:text-sm">
                Invite and manage team members in the company workspace.
              </p>
            </div>
          </div>
        </header>
      )}

      {inviteNotice && (
        <p role="status" className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm font-medium text-[#5B18E6]">{inviteNotice}</p>
      )}

      {/* Toolbar */}
      <div
        className={
          ownerView
            ? "grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_132px_auto]"
            : "grid grid-cols-2 gap-3 sm:flex sm:flex-row sm:items-center"
        }
      >
        <div
          className={`relative min-w-0 ${
            ownerView ? "" : "col-span-2 flex-1 sm:col-auto"
          }`}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="min-h-11 w-full rounded-xl border border-purple-200 bg-white py-2.5 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] shadow-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        <OwnerSelect
          value={showCount}
          options={SHOW_OPTIONS}
          onChange={(count) => {
            setShowCount(count);
            setPage(1);
          }}
          ariaLabel={`Show ${showCount} team members`}
          containerClassName={ownerView ? "w-full" : "w-full sm:w-[132px]"}
        />

        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setModalOpen(true);
          }}
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Invite Member
        </button>
      </div>

      {/* Role Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {ROLE_FILTERS.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={roleFilter === r}
            onClick={() => {
              setRoleFilter(r);
              setPage(1);
            }}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              roleFilter === r
                ? "owner-status-filter-active border-purple-200 bg-purple-100 text-[#6D28D9] shadow-sm"
                : "border-purple-100 bg-white text-[#475569] hover:bg-purple-50"
            }`}
          >
            {r}
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] leading-none ${
                roleFilter === r
                  ? "owner-status-filter-count bg-purple-200 text-[#6D28D9]"
                  : "bg-purple-50 text-[#6D28D9]"
              }`}
            >
              {countForRole(r)}
            </span>
          </button>
        ))}
      </div>

      {/* Users Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm md:block">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="whitespace-nowrap px-4 py-3">Team Member</th>
              <th className="whitespace-nowrap px-4 py-3">Role</th>
              <th className="px-4 py-3">Access Summary</th>
              <th className="whitespace-nowrap px-4 py-3">Status</th>
              <th className="whitespace-nowrap px-4 py-3 text-center">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-50">
            {pageItems.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                >
                  No team members match your search or filter.
                </td>
              </tr>
            ) : (
              pageItems.map((u) => (
                <tr
                  key={u.id}
                  className="transition-colors hover:bg-purple-50/30"
                >
                  <td className="px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-xs font-bold text-[#6D28D9]">
                        {u.name
                          .split(/\s+/)
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#14092A]">
                          {u.name}
                        </p>
                        <p className="truncate text-[11px] text-[#475569]">
                          {u.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ROLE_BADGES[u.role]}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td
                    className="max-w-[360px] px-4 py-3 text-xs leading-relaxed text-[#475569]"
                  >
                    {u.accessSummary}
                  </td>
                  <td className="px-4 py-3"><button type="button" onClick={() => onToggleUserStatus(u.id)} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors hover:opacity-80 ${STATUS_BADGES[u.status]}`}><span className={`h-1.5 w-1.5 rounded-full ${u.status === "Active" ? "bg-emerald-500" : u.status === "Invite Sent" ? "bg-amber-500" : "bg-slate-400"}`} />{u.status}</button></td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      aria-label={`Actions for ${u.name}`}
                      aria-expanded={actionMenu?.user.id === u.id}
                      onClick={(event) => {
                        const rect = event.currentTarget.getBoundingClientRect();
                        const openUp = window.innerHeight - rect.bottom < 190;
                        setActionMenu((current) =>
                          current?.user.id === u.id
                            ? null
                            : {
                                user: u,
                                top: openUp ? rect.top - 8 : rect.bottom + 8,
                                left: rect.right,
                                openUp,
                              }
                        );
                      }}
                      className="owner-open-details-action inline-flex h-9 w-9 items-center justify-center rounded-xl border border-purple-200 bg-purple-50 text-[#64748B] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-100 bg-white px-4 py-10 text-center text-sm text-[#94A3B8] shadow-sm">
            No team members match your search or filter.
          </div>
        ) : (
          pageItems.map((u) => (
            <article
              key={`mobile-${u.id}`}
              className="rounded-[1.4rem] border border-purple-100 bg-white p-4 shadow-[0_8px_24px_rgba(20,9,42,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-xs font-bold text-[#6D28D9]">
                    {u.name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#14092A]">
                      {u.name}
                    </p>
                    <p className="break-all text-xs text-[#64748B]">
                      {u.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Actions for ${u.name}`}
                  aria-expanded={actionMenu?.user.id === u.id}
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    const openUp = window.innerHeight - rect.bottom < 190;
                    setActionMenu({
                      user: u,
                      top: openUp ? rect.top - 8 : rect.bottom + 8,
                      left: rect.right,
                      openUp,
                    });
                  }}
                  className="owner-open-details-action shrink-0 rounded-xl border border-purple-200 bg-purple-50 p-2 text-[#64748B] transition-colors hover:bg-purple-100 hover:text-[#6D28D9]"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${ROLE_BADGES[u.role]}`}
                >
                  {u.role}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleUserStatus(u.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-80 ${STATUS_BADGES[u.status]}`}
                >
                  {u.status}
                </button>
              </div>
              <div className="mt-3 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Access summary
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                  {u.accessSummary}
                </p>
              </div>
            </article>
          ))
        )}
      </div>
      {actionMenu && typeof document !== "undefined" && createPortal(<><button type="button" aria-label="Close actions menu" onClick={() => setActionMenu(null)} className="fixed inset-0 z-[80] cursor-default" /><div className={`fixed z-[90] min-w-48 -translate-x-full rounded-xl border border-purple-100 bg-white p-1.5 shadow-xl ${actionMenu.openUp ? "-translate-y-full" : ""}`} style={{ top: actionMenu.top, left: actionMenu.left }}>
        {actionMenu.user.status === "Invite Sent" && <button type="button" onClick={() => { const menuUser = actionMenu.user; const names = menuUser.name.split(" "); setActionMenu(null); void sendTeamInvite({ firstName: names.slice(0, -1).join(" ") || names[0] || "", lastName: names.length > 1 ? names.at(-1) ?? "" : "", email: menuUser.email, role: menuUser.role }, { resend: true }).then(() => setInviteNotice(`Invite resent to ${menuUser.email}.`)).catch((resendError: unknown) => setInviteNotice(resendError instanceof Error ? resendError.message : "Could not resend the invite.")); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-amber-700 hover:bg-amber-50"><RefreshCw className="h-3.5 w-3.5" />Resend Invite</button>}
        {actionMenu.user.role !== "System Admin" && <button type="button" onClick={() => { setStatusUser(actionMenu.user); setActionMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#6D28D9] hover:bg-purple-50"><UserRoundCheck className="h-3.5 w-3.5" />Update Account Status</button>}
        {actionMenu.user.role !== "System Admin" && <button type="button" onClick={() => { setRemoveUser(actionMenu.user); setRemoveConfirmation(""); setActionMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"><UserRoundMinus className="h-3.5 w-3.5" />Remove</button>}
        <button type="button" onClick={() => { setEditingUser(actionMenu.user); setModalOpen(true); setActionMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#6D28D9] hover:bg-purple-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
      </div></>, document.body)}

      <PaginationFooter
        currentPage={safePage}
        totalPages={totalPages}
        startItem={filtered.length === 0 ? 0 : start + 1}
        endItem={Math.min(start + showCount, filtered.length)}
        totalItems={filtered.length}
        itemLabel="team members"
        onPageChange={setPage}
      />

      {modalOpen && (
        <UserAccountModal
          initialUser={editingUser}
          onClose={() => {
            setModalOpen(false);
            setEditingUser(null);
            if (openInviteOnMount) onInitialInviteHandled?.();
          }}
          onSave={(payload, editId) => {
            onSaveUser(payload, editId);
            setModalOpen(false);
            setEditingUser(null);
            if (openInviteOnMount) onInitialInviteHandled?.();
          }}
        />
      )}
      {statusUser && <AccountStatusModal user={statusUser} onClose={() => setStatusUser(null)} onSave={(status, reason) => { onSaveUser({ ...statusUser, status, statusReason: reason }, statusUser.id); setStatusUser(null); }} />}
      {removeUser && typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"><button type="button" aria-label="Close remove account dialog" onClick={() => setRemoveUser(null)} className="absolute inset-0 h-full w-full" /><section className="relative z-10 w-full max-w-md rounded-2xl border border-red-100 bg-white p-6 shadow-2xl"><h2 className="text-lg font-bold text-[#14092A]">Remove this account?</h2><p className="mt-2 text-sm leading-relaxed text-[#64748B]">This will remove <strong>{removeUser.name}</strong> from the FSudoLab team. This action cannot be undone.</p><label className="mt-4 block text-xs font-semibold text-[#14092A]">Type <span className="font-bold text-red-600">Delete</span> to confirm<input value={removeConfirmation} onChange={(event) => setRemoveConfirmation(event.target.value)} className="mt-1.5 w-full rounded-xl border border-red-200 px-3.5 py-2.5 text-sm font-normal outline-none focus:border-red-400" /></label><div className="mt-5 flex gap-2"><button type="button" onClick={() => setRemoveUser(null)} className="flex-1 rounded-xl border border-purple-200 py-2.5 text-xs font-semibold text-[#475569]">Cancel</button><button type="button" disabled={removeConfirmation !== "Delete"} onClick={() => { onRemoveUser?.(removeUser.id); setRemoveUser(null); }} className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Remove Account</button></div></section></div>, document.body)}
    </div>
  );
}
