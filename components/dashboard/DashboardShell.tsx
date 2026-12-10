"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookmarkCheck,
  CheckSquare,
  ChevronRight,
  Ellipsis,
  FolderKanban,
  History,
  KeyRound,
  LayoutDashboard,
  Layers,
  ListChecks,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  Settings2,
  Send,
  Sun,
  UserCircle2,
  Users,
  UserX,
} from "lucide-react";
import { NotificationBell } from "./NotificationBell";
import type { AdminTab, DashboardTab, OwnerTab } from "./types";

// ─── Employee Shell ───────────────────────────────────────────────────────────

interface DashboardShellProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  pendingCount: number;
  queuedCount: number;
  profileName: string;
  profilePhoto: string | null;
  onSignOut?: () => void;
  roleLabel: string;
  children: ReactNode;
}

function DashboardBrand({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 font-extrabold tracking-tight ${compact ? "text-lg" : "text-xl"}`}>
      <span className="text-[#14092A]">AI</span>
      <span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">Mail</span>
      <span className="h-1.5 w-1.5 rounded-full bg-[#9D2BFF]" />
    </span>
  );
}

const TAB_LABELS: Record<DashboardTab, string> = {
  dashboard: "Dashboard",
  setup: "Campaign & AI Setup",
  pending: "Pending Check",
  library: "Saved Email Library",
  contacts: "Saved Contact Lists",
  queue: "Send Queue",
  logs: "Activity Logs",
  accountActivity: "Account Activity",
  settings: "Settings",
  reports: "Reports",
  profile: "My Profile",
};

export function DashboardShell({
  activeTab,
  onTabChange,
  pendingCount,
  queuedCount,
  profileName,
  profilePhoto,
  onSignOut,
  roleLabel,
  children,
}: DashboardShellProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isDarkTheme, toggleTheme } = useOwnerTheme();

  useEffect(() => {
    if (isDarkTheme) {
      document.body.dataset.ownerTheme = "dark";
    } else {
      delete document.body.dataset.ownerTheme;
    }
    return () => {
      delete document.body.dataset.ownerTheme;
    };
  }, [isDarkTheme]);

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
    { id: "queue", label: "Send Queue", icon: Send, badge: queuedCount },
    { id: "library", label: "Saved Email Library", icon: BookmarkCheck },
    { id: "contacts", label: "Saved Contact Lists", icon: Users },
    { id: "logs", label: "Activity Logs", icon: History },
    { id: "accountActivity", label: "Account Activity", icon: UserCircle2 },
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];

  const handleSelectTab = (tab: DashboardTab) => {
    onTabChange(tab);
    setMoreMenuOpen(false);
  };

  return (
    <div className={`flex min-h-screen flex-col bg-gradient-to-br from-[#F4EEFF] via-[#FAF8FF] to-[#EFE8FF] text-[#14092A] lg:flex-row ${isDarkTheme ? "owner-theme-dark" : ""}`}>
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
              <DashboardBrand />
            </Link>
          ) : (
            <Link href="/" className="flex items-center" title="aeMAIL">
              <DashboardBrand compact />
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
          <button type="button" onClick={() => handleSelectTab("profile")} title={sidebarCollapsed ? profileName : undefined} className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${activeTab === "profile" ? "border-purple-300 bg-purple-50" : "border-purple-100 bg-[#FAF8FF] hover:border-purple-300 hover:bg-purple-50"}`}>
            {profilePhoto ? <img src={profilePhoto} alt="Profile" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-purple-200" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B18E6] to-[#C084FC] text-xs font-bold text-white ring-2 ring-purple-200">{profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
            {!sidebarCollapsed && <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-[#14092A]">{profileName}</p><p className="text-[11px] text-[#475569]">Employee • FSudoLab</p></div>}
            {!sidebarCollapsed && <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />}
          </button>

          <Link
            href="/login"
            onClick={(event) => {
              event.preventDefault();
              onSignOut?.();
            }}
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
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <DashboardBrand />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell role="employee" />
            <button
              type="button"
              onClick={() => handleSelectTab("profile")}
              aria-label="Open My Profile"
              className="h-9 w-9 overflow-hidden rounded-full ring-2 ring-purple-100"
            >
              {profilePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-[10px] font-bold text-white">
                  {profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
                </span>
              )}
            </button>
          </div>
        </header>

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
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDarkTheme ? "light" : "dark"} mode`}
              title={`Switch to ${isDarkTheme ? "light" : "dark"} mode`}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-100 bg-white text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              {isDarkTheme ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell role="employee" />
          </div>
        </div>

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          {children}
        </main>
        {moreMenuOpen && (
          <>
            <button
              type="button"
              aria-label="Close More menu"
              onClick={() => setMoreMenuOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/20 lg:hidden"
            />
            <section
              id="employee-more-menu"
              aria-label="More navigation"
              className="fixed inset-x-3 bottom-[4.75rem] z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-purple-100 bg-white p-2 shadow-[0_16px_44px_rgba(20,9,42,0.2)] lg:hidden"
            >
              <button type="button" onClick={() => handleSelectTab("library")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <BookmarkCheck className="h-4 w-4 text-[#6D28D9]" />Saved Email Library
              </button>
              <button type="button" onClick={() => handleSelectTab("contacts")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <Users className="h-4 w-4 text-[#6D28D9]" />Saved Contact Lists
              </button>
              <button type="button" onClick={() => handleSelectTab("logs")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <History className="h-4 w-4 text-[#6D28D9]" />Activity Logs
              </button>
              <button type="button" onClick={() => handleSelectTab("accountActivity")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <UserCircle2 className="h-4 w-4 text-[#6D28D9]" />Account Activity
              </button>
              <button type="button" onClick={() => handleSelectTab("reports")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <BarChart3 className="h-4 w-4 text-[#6D28D9]" />Reports
              </button>
              <button type="button" onClick={() => handleSelectTab("settings")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <Settings2 className="h-4 w-4 text-[#6D28D9]" />Settings
              </button>
              <button type="button" onClick={() => handleSelectTab("profile")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <UserCircle2 className="h-4 w-4 text-[#6D28D9]" />My Profile
              </button>
              <button type="button" onClick={toggleTheme} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                {isDarkTheme ? <Sun className="h-4 w-4 text-[#6D28D9]" /> : <Moon className="h-4 w-4 text-[#6D28D9]" />}
                Switch to {isDarkTheme ? "light" : "dark"} mode
              </button>
              <Link href="/login" onClick={(event) => { event.preventDefault(); setMoreMenuOpen(false); onSignOut?.(); }} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-purple-50 hover:text-[#14092A]">
                <LogOut className="h-4 w-4" />Sign Out
              </Link>
            </section>
          </>
        )}
        <nav
          className="fixed inset-x-0 bottom-0 z-[60] grid grid-cols-5 border-t border-purple-100 bg-white/95 px-1.5 py-2 shadow-[0_-8px_24px_rgba(20,9,42,0.10)] backdrop-blur lg:hidden"
          aria-label="Employee quick navigation"
        >
          {[
            { id: "dashboard" as DashboardTab, label: "Home", icon: LayoutDashboard },
            { id: "setup" as DashboardTab, label: "Setup", icon: SlidersHorizontal },
            { id: "pending" as DashboardTab, label: "Pending", icon: CheckSquare },
            { id: "queue" as DashboardTab, label: "Queue", icon: Send },
          ].map((item) => {
            const Icon = item.icon;
            const badge = item.id === "pending" ? pendingCount : item.id === "queue" ? queuedCount : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${activeTab === item.id ? "text-[#6D28D9]" : "text-[#64748B]"}`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {badge > 0 && <span className="absolute right-3 top-0.5 min-w-4 rounded-full bg-purple-600 px-1 text-[9px] leading-4 text-white">{badge}</span>}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreMenuOpen((open) => !open)}
            aria-expanded={moreMenuOpen}
            aria-controls="employee-more-menu"
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${moreMenuOpen || activeTab === "library" || activeTab === "contacts" || activeTab === "logs" || activeTab === "accountActivity" || activeTab === "reports" || activeTab === "settings" || activeTab === "profile" ? "text-[#6D28D9]" : "text-[#64748B]"}`}
          >
            <Ellipsis className="h-4 w-4" />
            More
          </button>
        </nav>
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

const OWNER_THEME_KEY = "aemail-owner-theme";
const OWNER_THEME_CHANGE_EVENT = "aemail-owner-theme-change";

function subscribeToOwnerTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(OWNER_THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(OWNER_THEME_CHANGE_EVENT, onChange);
  };
}

function getOwnerThemeSnapshot() {
  return window.localStorage.getItem(OWNER_THEME_KEY) === "dark";
}

function getOwnerThemeServerSnapshot() {
  return false;
}

export function useOwnerTheme() {
  const isDarkTheme = useSyncExternalStore(
    subscribeToOwnerTheme,
    getOwnerThemeSnapshot,
    getOwnerThemeServerSnapshot
  );
  const toggleTheme = () => {
    window.localStorage.setItem(OWNER_THEME_KEY, isDarkTheme ? "light" : "dark");
    window.dispatchEvent(new Event(OWNER_THEME_CHANGE_EVENT));
  };
  return { isDarkTheme, toggleTheme };
}

// ─── Owner Dashboard Shell ────────────────────────────────────────────────────

interface OwnerDashboardShellProps {
  activeTab: OwnerTab;
  onTabChange: (tab: OwnerTab) => void;
  roleLabel: string;
  headerTitle: string;
  profileName: string;
  profilePhoto: string | null;
  onSignOut?: () => void;
  children: ReactNode;
}

export function OwnerDashboardShell({
  activeTab,
  onTabChange,
  roleLabel,
  headerTitle,
  profileName,
  profilePhoto,
  onSignOut,
  children,
}: OwnerDashboardShellProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isDarkTheme, toggleTheme } = useOwnerTheme();

  useEffect(() => {
    if (isDarkTheme) {
      document.body.dataset.ownerTheme = "dark";
    } else {
      delete document.body.dataset.ownerTheme;
    }
    return () => {
      delete document.body.dataset.ownerTheme;
    };
  }, [isDarkTheme]);

  const ownerNavItems: {
    id: OwnerTab;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "campaigns", label: "Active Campaigns", icon: FolderKanban },
    { id: "queue", label: "Activity Logs", icon: ListChecks },
    { id: "sendQueue", label: "Send Queue", icon: Send },
    { id: "bounces", label: "Unsubscribes & Bounces", icon: UserX },
    { id: "team", label: "Team & Invites", icon: Users },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];

  const handleSelectTab = (tab: OwnerTab) => {
    onTabChange(tab);
    setMoreMenuOpen(false);
  };

  return (
    <div className={`owner-dashboard-theme flex min-h-screen flex-col bg-gradient-to-br from-[#F4EEFF] via-[#FAF8FF] to-[#EFE8FF] text-[#14092A] lg:flex-row ${isDarkTheme ? "owner-theme-dark" : ""}`}>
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
              <DashboardBrand />
            </Link>
          ) : (
            <Link href="/" className="flex items-center" title="aeMAIL">
              <DashboardBrand compact />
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
          <button type="button" onClick={() => handleSelectTab("profile")} title={sidebarCollapsed ? profileName : undefined} className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${activeTab === "profile" ? "border-purple-300 bg-purple-50" : "border-purple-100 bg-[#FAF8FF] hover:border-purple-300 hover:bg-purple-50"}`}>{profilePhoto ? <img src={profilePhoto} alt="Owner profile" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-purple-200" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B18E6] to-[#C084FC] text-xs font-bold text-white ring-2 ring-purple-200">{profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}{!sidebarCollapsed && <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-[#14092A]">{profileName}</p><p className="text-[11px] text-[#475569]">Owner • FSudoLab</p></div>}{!sidebarCollapsed && <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />}</button>

          <Link
            href="/login"
            title={sidebarCollapsed ? "Sign Out" : undefined}
            onClick={(event) => {
              event.preventDefault();
              onSignOut?.();
            }}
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
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <DashboardBrand />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell role="owner" />
            <button type="button" onClick={() => handleSelectTab("profile")} aria-label="Open My Profile" className="h-8 w-8 overflow-hidden rounded-full ring-2 ring-purple-100">{profilePhoto ? <img src={profilePhoto} alt="Owner profile" className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-[10px] font-bold text-white">{profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}</button>
          </div>
        </header>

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
          <div className="flex items-center gap-3">
            <button type="button" onClick={toggleTheme} aria-label={`Switch to ${isDarkTheme ? "light" : "dark"} mode`} title={`Switch to ${isDarkTheme ? "light" : "dark"} mode`} className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-100 bg-white text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">
              {isDarkTheme ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell role="owner" />
          </div>
        </div>

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-24 py-6 sm:px-6 lg:px-8 lg:pb-8">
          {children}
        </main>
        {moreMenuOpen && (
          <>
            <button type="button" aria-label="Close More menu" onClick={() => setMoreMenuOpen(false)} className="fixed inset-0 z-40 bg-slate-950/20 lg:hidden" />
            <section id="owner-more-menu" aria-label="More navigation" className="fixed inset-x-3 bottom-[4.75rem] z-50 rounded-2xl border border-purple-100 bg-white p-2 shadow-[0_16px_44px_rgba(20,9,42,0.2)] lg:hidden">
              <button type="button" onClick={() => handleSelectTab("team")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <Users className="h-4 w-4 text-[#6D28D9]" />Team & Invites
              </button>
              <button type="button" onClick={() => handleSelectTab("sendQueue")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <Send className="h-4 w-4 text-[#6D28D9]" />Send Queue
              </button>
              <button type="button" onClick={() => handleSelectTab("profile")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <UserCircle2 className="h-4 w-4 text-[#6D28D9]" />My Profile
              </button>
              <button type="button" onClick={() => handleSelectTab("settings")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <Settings2 className="h-4 w-4 text-[#6D28D9]" />Settings
              </button>
              <button type="button" onClick={toggleTheme} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                {isDarkTheme ? <Sun className="h-4 w-4 text-[#6D28D9]" /> : <Moon className="h-4 w-4 text-[#6D28D9]" />}
                Switch to {isDarkTheme ? "light" : "dark"} mode
              </button>
              <Link href="/login" onClick={(event) => { event.preventDefault(); setMoreMenuOpen(false); onSignOut?.(); }} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-purple-50 hover:text-[#14092A]">
                <LogOut className="h-4 w-4" />Sign Out
              </Link>
            </section>
          </>
        )}
        <nav className="fixed inset-x-0 bottom-0 z-[60] grid grid-cols-5 border-t border-purple-100 bg-white/95 px-1.5 py-2 shadow-[0_-8px_24px_rgba(20,9,42,0.10)] backdrop-blur lg:hidden" aria-label="Owner quick navigation">
          {[{ id: "overview" as OwnerTab, label: "Overview", icon: LayoutDashboard }, { id: "campaigns" as OwnerTab, label: "Campaigns", icon: Layers }, { id: "queue" as OwnerTab, label: "Activity", icon: ListChecks }, { id: "bounces" as OwnerTab, label: "Blocked", icon: UserX }].map((item) => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => handleSelectTab(item.id)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${activeTab === item.id ? "text-[#6D28D9]" : "text-[#64748B]"}`}><Icon className="h-4 w-4" />{item.label}</button>; })}
          <button type="button" onClick={() => setMoreMenuOpen((open) => !open)} aria-expanded={moreMenuOpen} aria-controls="owner-more-menu" className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${moreMenuOpen || activeTab === "team" || activeTab === "profile" || activeTab === "settings" || activeTab === "sendQueue" ? "text-[#6D28D9]" : "text-[#64748B]"}`}>
            <Ellipsis className="h-4 w-4" />More
          </button>
        </nav>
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
  profileName?: string;
  profilePhoto?: string | null;
  onSignOut?: () => void;
}

export function AdminDashboardShell({
  activeTab,
  onTabChange,
  roleLabel,
  headerTitle,
  children,
  profileName = roleLabel,
  profilePhoto = null,
  onSignOut,
}: AdminDashboardShellProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isDarkTheme, toggleTheme } = useOwnerTheme();

  useEffect(() => {
    if (isDarkTheme) {
      document.body.dataset.ownerTheme = "dark";
    } else {
      delete document.body.dataset.ownerTheme;
    }
    return () => {
      delete document.body.dataset.ownerTheme;
    };
  }, [isDarkTheme]);

  const adminNavItems: {
    id: AdminTab;
    label: string;
    icon: typeof SlidersHorizontal;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "rules", label: "Sending & Batch Rules", icon: SlidersHorizontal },
    { id: "users", label: "Users & Permissions", icon: Users },
    { id: "api", label: "API Connections", icon: KeyRound },
    { id: "unsubscribed", label: "Unsubscribed List", icon: UserX },
    { id: "auditLog", label: "Audit Log", icon: History },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];

  const handleSelectTab = (tab: AdminTab) => {
    onTabChange(tab);
    setMoreMenuOpen(false);
  };

  return (
    <div className={`flex min-h-screen flex-col bg-gradient-to-br from-[#F4EEFF] via-[#FAF8FF] to-[#EFE8FF] text-[#14092A] lg:flex-row ${isDarkTheme ? "owner-theme-dark" : ""}`}>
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
              <span className="text-xl font-extrabold tracking-tight text-[#14092A]">AI <span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">Mail</span><span className="ml-1 text-[#9D2BFF]">•</span></span>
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
            <button type="button" onClick={() => handleSelectTab("profile")} title={profileName} className="flex w-full items-center justify-center rounded-xl border border-purple-100 bg-[#FAF8FF] p-2.5">
              {profilePhoto ? <img src={profilePhoto} alt="Admin profile" className="h-6 w-6 rounded-full object-cover" /> : <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-[10px] font-bold text-white">{profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => handleSelectTab("profile")} className="flex w-full items-center gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5 text-left hover:border-purple-300 hover:bg-purple-50">
                {profilePhoto ? <img src={profilePhoto} alt="Admin profile" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-purple-200" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-xs font-bold text-white ring-2 ring-purple-200">{profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#14092A]">
                    {profileName}
                  </p>
                  <p className="text-[11px] text-[#475569]">System Admin • FSudoLab</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-[#94A3B8]" />
              </button>

            </>
          )}

          <Link
            href="/login"
            title={sidebarCollapsed ? "Sign Out" : undefined}
            onClick={(event) => {
              event.preventDefault();
              onSignOut?.();
            }}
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
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="text-xl font-extrabold tracking-tight text-[#14092A]">AI <span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">Mail</span><span className="ml-1 text-[#9D2BFF]">•</span></span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell role="admin" />
            <button type="button" onClick={() => handleSelectTab("profile")} aria-label="Open My Profile" className="h-9 w-9 overflow-hidden rounded-full ring-2 ring-purple-100">
              {profilePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profilePhoto} alt="Admin profile" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5B18E6] to-[#9D2BFF] text-[10px] font-bold text-white">{profileName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
              )}
            </button>
          </div>
        </header>

        {/* Desktop Workspace Header */}
        <div className="sticky top-0 z-40 hidden border-b border-purple-100 bg-white/90 px-4 py-3.5 backdrop-blur lg:flex lg:items-center lg:justify-between lg:px-8">
          <div>
            <h1 className="text-lg font-bold text-[#14092A]">{headerTitle}</h1>
            <p className="mt-0.5 text-xs text-[#475569]">
              Welcome back, {roleLabel}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={toggleTheme} aria-label={`Switch to ${isDarkTheme ? "light" : "dark"} mode`} title={`Switch to ${isDarkTheme ? "light" : "dark"} mode`} className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-100 bg-white text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">
              {isDarkTheme ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell role="admin" />
          </div>
        </div>

        {/* Page Content */}
        <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          {children}
        </main>
        {moreMenuOpen && (
          <>
            <button type="button" aria-label="Close More menu" onClick={() => setMoreMenuOpen(false)} className="fixed inset-0 z-40 bg-slate-950/20 lg:hidden" />
            <section id="admin-more-menu" aria-label="More navigation" className="fixed inset-x-3 bottom-[4.75rem] z-50 rounded-2xl border border-purple-100 bg-white p-2 shadow-[0_16px_44px_rgba(20,9,42,0.2)] lg:hidden">
              <button type="button" onClick={() => handleSelectTab("api")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <KeyRound className="h-4 w-4 text-[#6D28D9]" />API Connections
              </button>
              <button type="button" onClick={() => handleSelectTab("auditLog")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <History className="h-4 w-4 text-[#6D28D9]" />Audit Log
              </button>
              <button type="button" onClick={() => handleSelectTab("settings")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <Settings2 className="h-4 w-4 text-[#6D28D9]" />Settings
              </button>
              <button type="button" onClick={() => handleSelectTab("profile")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                <UserCircle2 className="h-4 w-4 text-[#6D28D9]" />My Profile
              </button>
              <button type="button" onClick={toggleTheme} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#14092A] hover:bg-purple-50">
                {isDarkTheme ? <Sun className="h-4 w-4 text-[#6D28D9]" /> : <Moon className="h-4 w-4 text-[#6D28D9]" />}
                Switch to {isDarkTheme ? "light" : "dark"} mode
              </button>
              <Link href="/login" onClick={(event) => { event.preventDefault(); setMoreMenuOpen(false); onSignOut?.(); }} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#475569] hover:bg-purple-50 hover:text-[#14092A]">
                <LogOut className="h-4 w-4" />Sign Out
              </Link>
            </section>
          </>
        )}
        <nav className="fixed inset-x-0 bottom-0 z-[60] grid grid-cols-5 border-t border-purple-100 bg-white/95 px-1.5 py-2 shadow-[0_-8px_24px_rgba(20,9,42,0.10)] backdrop-blur lg:hidden" aria-label="Admin quick navigation">
          {[
            { id: "dashboard" as AdminTab, label: "Overview", icon: LayoutDashboard },
            { id: "rules" as AdminTab, label: "Rules", icon: SlidersHorizontal },
            { id: "users" as AdminTab, label: "Team", icon: Users },
            { id: "unsubscribed" as AdminTab, label: "Blocked", icon: UserX },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} type="button" onClick={() => handleSelectTab(item.id)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${activeTab === item.id ? "text-[#6D28D9]" : "text-[#64748B]"}`}>
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
          <button type="button" onClick={() => setMoreMenuOpen((open) => !open)} aria-expanded={moreMenuOpen} aria-controls="admin-more-menu" className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold ${moreMenuOpen || activeTab === "api" || activeTab === "auditLog" || activeTab === "settings" || activeTab === "profile" ? "text-[#6D28D9]" : "text-[#64748B]"}`}>
            <Ellipsis className="h-4 w-4" />
            More
          </button>
        </nav>
      </div>
    </div>
  );
}
