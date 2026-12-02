"use client";

import { useState } from "react";
import {
  ChevronDown,
  Pencil,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { PaginationFooter } from "../PaginationFooter";
import type {
  AdminUserAccount,
  AdminUserRole,
  AdminUserStatus,
} from "../types";

type RoleFilter = "All" | AdminUserRole;

const ROLE_FILTERS: RoleFilter[] = ["All", "Employee", "Owner", "System Admin"];

const ROLE_BADGES: Record<AdminUserRole, string> = {
  Employee: "bg-purple-100 text-[#6D28D9]",
  Owner: "bg-indigo-100 text-indigo-700",
  "System Admin": "bg-slate-200 text-slate-800",
};

const DEFAULT_ACCESS_SUMMARY: Record<AdminUserRole, string> = {
  Employee: "Upload CSV, check drafts, save emails, send batches",
  Owner: "View all campaigns, sending logs, and team reports",
  "System Admin": "Manage sending rules, users, API keys, and blocked list",
};

interface UserModalProps {
  initialUser: AdminUserAccount | null;
  onClose: () => void;
  onSave: (payload: Omit<AdminUserAccount, "id">, editId?: string) => void;
}

function UserAccountModal({ initialUser, onClose, onSave }: UserModalProps) {
  const [name, setName] = useState(initialUser?.name ?? "");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [role, setRole] = useState<AdminUserRole>(
    initialUser?.role ?? "Employee"
  );
  const [status, setStatus] = useState<AdminUserStatus>(
    initialUser?.status ?? "Active"
  );
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("Please enter both full name and FSudoLab email.");
      return;
    }
    onSave(
      {
        name: name.trim(),
        email: email.trim(),
        role,
        accessSummary: DEFAULT_ACCESS_SUMMARY[role],
        status,
      },
      initialUser?.id
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-5 py-4">
          <h3 className="text-sm font-bold text-[#14092A]">
            {initialUser ? "Edit Team Member" : "Add Team Member"}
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

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              Full Name
            </label>
            <input
              type="text"
              placeholder="e.g., Marco Reyes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              FSudoLab Email
            </label>
            <input
              type="email"
              placeholder="e.g., marco@fsudolab.com"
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
              onChange={(e) => setRole(e.target.value as AdminUserRole)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              <option value="Employee">Employee / Campaign Creator</option>
              <option value="Owner">Owner</option>
              <option value="System Admin">System Admin</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
              Status
            </label>
            <div className="flex gap-2">
              {(["Active", "Disabled"] as AdminUserStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition-colors ${
                    status === s
                      ? "border-[#6D28D9] bg-purple-50 text-[#6D28D9]"
                      : "border-purple-200 bg-white text-[#475569] hover:bg-purple-50/50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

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
              className="flex-1 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-600/20 hover:opacity-90"
            >
              {initialUser ? "Save Changes" : "Add Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AdminUsersTabProps {
  users: AdminUserAccount[];
  onSaveUser: (payload: Omit<AdminUserAccount, "id">, editId?: string) => void;
  onToggleUserStatus: (id: string) => void;
}

export function AdminUsersTab({
  users,
  onSaveUser,
  onToggleUserStatus,
}: AdminUsersTabProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");
  const [showCount, setShowCount] = useState(5);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserAccount | null>(null);

  const filtered = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "All" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / showCount));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * showCount;
  const pageItems = filtered.slice(start, start + showCount);

  return (
    <div className="space-y-5">
      {/* Dark Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] px-5 py-4 text-white shadow-lg shadow-purple-950/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-purple-500/10 blur-2xl"
        />
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-purple-300" />
          <div>
            <p className="text-sm font-bold">Users &amp; Permissions</p>
            <p className="text-xs text-purple-300">
              Manage FSudoLab team accounts, workspace roles, and access status.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-purple-200 bg-white py-2 pl-9 pr-4 text-sm text-[#14092A] placeholder-[#94A3B8] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
        </div>

        <div className="relative shrink-0">
          <select
            value={showCount}
            onChange={(e) => {
              setShowCount(Number(e.target.value));
              setPage(1);
            }}
            className="appearance-none rounded-xl border border-purple-200 bg-white py-2 pl-3 pr-8 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          >
            {[5, 10, 20].map((n) => (
              <option key={n} value={n}>
                Show: {n}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setModalOpen(true);
          }}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add Team Member
        </button>
      </div>

      {/* Role Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {ROLE_FILTERS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRoleFilter(r);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              roleFilter === r
                ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm"
                : "bg-purple-50 text-[#475569] hover:bg-purple-100"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-2xl border border-purple-100 bg-white shadow-sm">
        <table className="w-full min-w-[740px] text-sm">
          <thead>
            <tr className="bg-purple-50/70 text-left text-xs font-semibold text-[#475569]">
              <th className="px-4 py-3">Team Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Access Summary</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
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
                    <p className="font-semibold text-[#14092A]">{u.name}</p>
                    <p className="text-[11px] text-[#475569]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ROLE_BADGES[u.role]}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {u.accessSummary}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onToggleUserStatus(u.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                        u.status === "Active"
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          u.status === "Active"
                            ? "bg-emerald-500"
                            : "bg-slate-400"
                        }`}
                      />
                      {u.status}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUser(u);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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
          }}
          onSave={(payload, editId) => {
            onSaveUser(payload, editId);
            setModalOpen(false);
            setEditingUser(null);
          }}
        />
      )}
    </div>
  );
}
