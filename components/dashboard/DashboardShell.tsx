"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookmarkCheck,
  CheckSquare,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  UserCircle2,
  Users,
  UserX,
  X,
} from "lucide-react";
import { NotificationBell } from "./NotificationBell";
import type { AdminTab, DashboardTab, OwnerTab } from "./types";

// ─── Employee Shell ───────────────────────────────────────────────────────────

interface DashboardShellProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  pendingCount: number;
  roleLabel: string;
  children: ReactNode;
}

const TAB_LABELS: Record<DashboardTab, string> = {
  dashboard: "Dashboard",
  setup: "Campaign & AI Setup",
  pending: "Pending Check",
  library: "Saved Email Library",
  contacts: "Saved Contact Lists",
  queue: "Queue & Logs",
  reports: "Reports",
};

export function DashboardShell({
  activeTab,
  onTabChange,
  pendingCount,
  roleLabel,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: typeof SlidersHorizontal;
    badge?: number;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "setup", label: "Campaign & AI Setup", icon: SlidersHorizontal },
    {
      id: "pending",
      label: "Pending Check",
      icon: CheckSquare,
      badge: pendingCount,
    },
    { id: "library", label: "Saved Email Library", icon: BookmarkCheck },
    { id: "contacts", label: "Saved Contact Lists", icon: Users },
    { id: "queue", label: "Queue & Logs", icon: ListChecks },
    { id: "reports", label: "Reports", icon: BarChart3 },
  ];

  const handleSelectTab = (tab: DashboardTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-gradient-to-br from-[#F4EEFF] via-[#FAF8FF] to-[#EFE8FF] text-[#14092A]">
      {/* Desktop Left Sidebar — Fixed Full-Height, Collapsible, Clean White */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 border-r border-purple-100 bg-white transition-all duration-200 ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Sidebar Header: Transparent Logo + Collapse/Expand Toggle */}
        <div
          className={`flex h-16 items-center border-b border-purple-100 ${
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!sidebarCollapsed ? (
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                alt="aeMAIL logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
          ) : (
            <Link href="/" className="flex items-center" title="aeMAIL">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Purple%20Ae%20Orbit%20Logo.png"
                alt="aeMAIL icon"
                className="h-8 w-8 object-contain"
              />
            </Link>
          )}

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-purple-100/70 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav
          aria-label="Dashboard Navigation"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium transition-all duration-150 ${
                  sidebarCollapsed
                    ? "justify-center px-2"
                    : "justify-between px-3.5"
                } ${
                  isActive
                    ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-md shadow-purple-600/20"
                    : "text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </span>
                {!sidebarCollapsed && typeof item.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-purple-50 text-[#6D28D9]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Badge & Sign Out — Pinned cleanly at bottom */}
        <div className="mt-auto space-y-2.5 border-t border-purple-100 p-3">
          {sidebarCollapsed ? (
            <div
              title={roleLabel}
              className="flex items-center justify-center rounded-xl border border-purple-100 bg-[#FAF8FF] p-2.5"
            >
              <UserCircle2 className="h-5 w-5 text-[#6D28D9]" />
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <UserCircle2 className="h-5 w-5 shrink-0 text-[#6D28D9]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#14092A]">
                  {roleLabel}
                </p>
                <p className="text-[11px] text-[#475569]">Outreach Workspace</p>
              </div>
            </div>
          )}

          <Link
            href="/login"
            title={sidebarCollapsed ? "Sign Out" : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-purple-300 hover:bg-purple-50 hover:text-[#14092A] ${
              sidebarCollapsed ? "px-2" : "px-3.5"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Subtle decorative purple ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-0 top-20 h-80 w-80 rounded-full bg-purple-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed bottom-0 left-1/3 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl"
        />

        {/* Clean Single Sticky Mobile Header (No horizontal scrollbar) */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-purple-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center rounded-xl border border-purple-100 bg-white p-2 text-[#14092A] transition-colors hover:bg-purple-50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                alt="aeMAIL logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
          </div>

          <NotificationBell role="owner" />
        </header>

        {/* Mobile Full-Height Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            {/* Dark Backdrop */}
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            />

            {/* Drawer Panel */}
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-purple-100 bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-purple-100 px-4">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                    alt="aeMAIL logo"
                    className="h-8 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav
                aria-label="Mobile Navigation"
                className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-md shadow-purple-600/20"
                          : "text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === "number" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-purple-50 text-[#6D28D9]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-auto space-y-2.5 border-t border-purple-100 p-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
                  <UserCircle2 className="h-5 w-5 shrink-0 text-[#6D28D9]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#14092A]">
                      {roleLabel}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Outreach Workspace
                    </p>
                  </div>
                </div>

                <Link
                  href="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </Link>
              </div>
            </aside>
          </div>
        )}

        {/* Workspace Header Bar (Desktop) — sticky z-40 so Notification Dropdown floats above all cards */}
        <div className="sticky top-0 z-40 hidden border-b border-purple-100 bg-white/90 px-4 py-3.5 backdrop-blur lg:flex lg:items-center lg:justify-between lg:px-8">
          <div>
            <h1 className="text-lg font-bold text-[#14092A]">
              {TAB_LABELS[activeTab]}
            </h1>
            <p className="mt-0.5 text-xs text-[#475569]">
              Welcome back, {roleLabel}
            </p>
          </div>
          <NotificationBell role="owner" />
        </div>

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}


// ─── Shared Sidebar Render Helper ─────────────────────────────────────────────

function SidebarNav<T extends string>({
  items,
  activeTab,
  onSelect,
  collapsed,
}: {
  items: { id: T; label: string; icon: typeof LayoutDashboard; badge?: number }[];
  activeTab: T;
  onSelect: (id: T) => void;
  collapsed: boolean;
}) {
  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            title={collapsed ? item.label : undefined}
            className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium transition-all duration-150 ${
              collapsed ? "justify-center px-2" : "justify-between px-3.5"
            } ${
              isActive
                ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-md shadow-purple-600/20"
                : "text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </span>
            {!collapsed && typeof item.badge === "number" && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-purple-50 text-[#6D28D9]"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </>
  );
}

// ─── Owner Dashboard Shell ────────────────────────────────────────────────────

interface OwnerDashboardShellProps {
  activeTab: OwnerTab;
  onTabChange: (tab: OwnerTab) => void;
  roleLabel: string;
  headerTitle: string;
  children: ReactNode;
}

export function OwnerDashboardShell({
  activeTab,
  onTabChange,
  roleLabel,
  headerTitle,
  children,
}: OwnerDashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const ownerNavItems: {
    id: OwnerTab;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "campaigns", label: "Active Campaigns", icon: FolderKanban },
    { id: "queue", label: "Queue & Sending Logs", icon: ListChecks },
    { id: "bounces", label: "Unsubscribes & Bounces", icon: UserX },
  ];

  const handleSelectTab = (tab: OwnerTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-gradient-to-br from-[#F4EEFF] via-[#FAF8FF] to-[#EFE8FF] text-[#14092A]">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 border-r border-purple-100 bg-white transition-all duration-200 ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Logo + Collapse */}
        <div
          className={`flex h-16 items-center border-b border-purple-100 ${
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!sidebarCollapsed ? (
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                alt="aeMAIL logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
          ) : (
            <Link href="/" className="flex items-center" title="aeMAIL">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Purple%20Ae%20Orbit%20Logo.png"
                alt="aeMAIL icon"
                className="h-8 w-8 object-contain"
              />
            </Link>
          )}
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-purple-100/70 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav
          aria-label="Owner Navigation"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
        >
          <SidebarNav
            items={ownerNavItems}
            activeTab={activeTab}
            onSelect={handleSelectTab}
            collapsed={sidebarCollapsed}
          />
        </nav>

        {/* Bottom User Badge */}
        <div className="mt-auto space-y-2.5 border-t border-purple-100 p-3">
          {sidebarCollapsed ? (
            <div
              title={roleLabel}
              className="flex items-center justify-center rounded-xl border border-purple-100 bg-[#FAF8FF] p-2.5"
            >
              <UserCircle2 className="h-5 w-5 text-[#6D28D9]" />
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
              <UserCircle2 className="h-5 w-5 shrink-0 text-[#6D28D9]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#14092A]">
                  {roleLabel}
                </p>
                <p className="text-[11px] text-[#475569]">
                  FSudoLab Executive View
                </p>
              </div>
            </div>
          )}

          <Link
            href="/login"
            title={sidebarCollapsed ? "Sign Out" : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-purple-300 hover:bg-purple-50 hover:text-[#14092A] ${
              sidebarCollapsed ? "px-2" : "px-3.5"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Purple ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-0 top-20 h-80 w-80 rounded-full bg-purple-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed bottom-0 left-1/3 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl"
        />

        {/* Mobile sticky header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-purple-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center rounded-xl border border-purple-100 bg-white p-2 text-[#14092A] transition-colors hover:bg-purple-50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                alt="aeMAIL logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
          </div>
          <NotificationBell role="owner" />
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-purple-100 bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-purple-100 px-4">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                    alt="aeMAIL logo"
                    className="h-8 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav
                aria-label="Mobile Owner Navigation"
                className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
              >
                <SidebarNav
                  items={ownerNavItems}
                  activeTab={activeTab}
                  onSelect={handleSelectTab}
                  collapsed={false}
                />
              </nav>

              <div className="mt-auto space-y-2.5 border-t border-purple-100 p-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
                  <UserCircle2 className="h-5 w-5 shrink-0 text-[#6D28D9]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#14092A]">
                      {roleLabel}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      FSudoLab Executive View
                    </p>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </Link>
              </div>
            </aside>
          </div>
        )}

        {/* Desktop Workspace Header */}
        <div className="sticky top-0 z-40 hidden border-b border-purple-100 bg-white/90 px-4 py-3.5 backdrop-blur lg:flex lg:items-center lg:justify-between lg:px-8">
          <div>
            <h1 className="text-lg font-bold text-[#14092A]">
              {headerTitle}
            </h1>
            <p className="mt-0.5 text-xs text-[#475569]">
              Welcome back, {roleLabel} · FSudoLab Executive View
            </p>
          </div>
          <NotificationBell role="owner" />
        </div>

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}


// ─── System Admin Dashboard Shell ─────────────────────────────────────────────

interface AdminDashboardShellProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  roleLabel: string;
  headerTitle: string;
  children: ReactNode;
}

export function AdminDashboardShell({
  activeTab,
  onTabChange,
  roleLabel,
  headerTitle,
  children,
}: AdminDashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const adminNavItems: {
    id: AdminTab;
    label: string;
    icon: typeof SlidersHorizontal;
  }[] = [
    { id: "rules", label: "Sending & Batch Rules", icon: SlidersHorizontal },
    { id: "users", label: "Users & Permissions", icon: Users },
    { id: "api", label: "API & Domain Setup", icon: KeyRound },
    { id: "unsubscribed", label: "Unsubscribed List", icon: UserX },
  ];

  const handleSelectTab = (tab: AdminTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-gradient-to-br from-[#F4EEFF] via-[#FAF8FF] to-[#EFE8FF] text-[#14092A]">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 border-r border-purple-100 bg-white transition-all duration-200 ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Logo + Collapse */}
        <div
          className={`flex h-16 items-center border-b border-purple-100 ${
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!sidebarCollapsed ? (
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                alt="aeMAIL logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
          ) : (
            <Link href="/" className="flex items-center" title="aeMAIL">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Purple%20Ae%20Orbit%20Logo.png"
                alt="aeMAIL icon"
                className="h-8 w-8 object-contain"
              />
            </Link>
          )}
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-purple-100/70 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#6D28D9]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav
          aria-label="System Admin Navigation"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
        >
          <SidebarNav
            items={adminNavItems}
            activeTab={activeTab}
            onSelect={handleSelectTab}
            collapsed={sidebarCollapsed}
          />
        </nav>

        {/* Bottom User Badge, Quick Role Preview & Sign Out */}
        <div className="mt-auto space-y-2.5 border-t border-purple-100 p-3">
          {sidebarCollapsed ? (
            <div
              title={roleLabel}
              className="flex items-center justify-center rounded-xl border border-purple-100 bg-[#FAF8FF] p-2.5"
            >
              <UserCircle2 className="h-5 w-5 text-[#6D28D9]" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
                <UserCircle2 className="h-5 w-5 shrink-0 text-[#6D28D9]" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#14092A]">
                    {roleLabel}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    System &amp; Access Settings
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 rounded-xl border border-purple-100/80 bg-purple-50/50 px-2.5 py-1.5 text-[10px] font-semibold">
                <span className="text-[#475569]">Preview:</span>
                <div className="flex gap-1.5">
                  <Link
                    href="/dashboard?role=employee"
                    className="text-[#6D28D9] hover:underline"
                  >
                    Employee
                  </Link>
                  <span className="text-purple-300">·</span>
                  <Link
                    href="/dashboard?role=owner"
                    className="text-[#6D28D9] hover:underline"
                  >
                    Owner
                  </Link>
                </div>
              </div>
            </>
          )}

          <Link
            href="/login"
            title={sidebarCollapsed ? "Sign Out" : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-purple-300 hover:bg-purple-50 hover:text-[#14092A] ${
              sidebarCollapsed ? "px-2" : "px-3.5"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-0 top-20 h-80 w-80 rounded-full bg-purple-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed bottom-0 left-1/3 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl"
        />

        {/* Mobile sticky header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-purple-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center rounded-xl border border-purple-100 bg-white p-2 text-[#14092A] transition-colors hover:bg-purple-50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                alt="aeMAIL logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
          </div>
          <NotificationBell role="admin" />
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-purple-100 bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-purple-100 px-4">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                    alt="aeMAIL logo"
                    className="h-8 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav
                aria-label="Mobile System Admin Navigation"
                className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
              >
                <SidebarNav
                  items={adminNavItems}
                  activeTab={activeTab}
                  onSelect={handleSelectTab}
                  collapsed={false}
                />
              </nav>

              <div className="mt-auto space-y-2.5 border-t border-purple-100 p-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
                  <UserCircle2 className="h-5 w-5 shrink-0 text-[#6D28D9]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#14092A]">
                      {roleLabel}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      System &amp; Access Settings
                    </p>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-purple-50 hover:text-[#14092A]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </Link>
              </div>
            </aside>
          </div>
        )}

        {/* Desktop Workspace Header */}
        <div className="sticky top-0 z-40 hidden border-b border-purple-100 bg-white/90 px-4 py-3.5 backdrop-blur lg:flex lg:items-center lg:justify-between lg:px-8">
          <div>
            <h1 className="text-lg font-bold text-[#14092A]">{headerTitle}</h1>
            <p className="mt-0.5 text-xs text-[#475569]">
              Welcome back, {roleLabel}
            </p>
          </div>
          <NotificationBell role="admin" />
        </div>

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
