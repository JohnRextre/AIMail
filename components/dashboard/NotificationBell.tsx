"use client";

import { useState, useRef, useEffect } from "react";
import {
  AlertTriangle,
  Bell,
  Clock,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface NotificationItem {
  id: string;
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  message: string;
  time: string;
  unread: boolean;
}

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const ref = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const loadNotifications = async () => {
      const [draftResult, queueResult, campaignResult, blockedResult, settingsResult] = await Promise.all([
        supabase.from("drafts").select("id, created_at").eq("status", "Pending Check").order("created_at", { ascending: false }).limit(5),
        supabase.from("queue_items").select("id, status, recipient, sent_at, created_at").order("created_at", { ascending: false }).limit(10),
        supabase.from("campaigns").select("id, name, status, updated_at").order("updated_at", { ascending: false }).limit(5),
        supabase.from("blocked_contacts").select("id, email, created_at").order("created_at", { ascending: false }).limit(5),
        supabase.from("workspace_settings").select("campaign_alerts, sending_alerts, team_alerts").eq("id", 1).maybeSingle(),
      ]);
      if (!active) return;

      const settings = settingsResult.data as { campaign_alerts?: boolean; sending_alerts?: boolean; team_alerts?: boolean } | null;
      const items: NotificationItem[] = [];
      if (settings?.sending_alerts !== false) {
        const pending = draftResult.data ?? [];
        if (pending.length > 0) {
          items.push({
            id: `drafts-${pending.length}`,
            icon: Clock,
            iconColor: "text-amber-600",
            iconBg: "bg-amber-50",
            message: `${pending.length} draft${pending.length === 1 ? " needs" : "s need"} employee review.`,
            time: "Pending review",
            unread: true,
          });
        }
        const failed = (queueResult.data ?? []).filter((item) => item.status === "Failed");
        if (failed.length > 0) {
          items.push({
            id: `failed-${failed.length}`,
            icon: AlertTriangle,
            iconColor: "text-red-600",
            iconBg: "bg-red-50",
            message: `${failed.length} email${failed.length === 1 ? " failed" : "s failed"} delivery.`,
            time: "Recent sending activity",
            unread: true,
          });
        }
      }
      if (settings?.campaign_alerts !== false) {
        const completed = (campaignResult.data ?? []).filter((item) => item.status === "Completed");
        for (const campaign of completed.slice(0, 3)) {
          items.push({
            id: `campaign-${campaign.id}`,
            icon: CheckCircle2,
            iconColor: "text-emerald-600",
            iconBg: "bg-emerald-50",
            message: `${campaign.name} was completed.`,
            time: "Campaign update",
            unread: true,
          });
        }
      }
      if (settings?.team_alerts !== false) {
        const blocked = blockedResult.data ?? [];
        if (blocked.length > 0) {
          items.push({
            id: `blocked-${blocked.length}`,
            icon: Bell,
            iconColor: "text-[#6D28D9]",
            iconBg: "bg-purple-50",
            message: `${blocked.length} protected contact${blocked.length === 1 ? "" : "s"} added to the suppression list.`,
            time: "Workspace protection",
            unread: true,
          });
        }
      }
      setNotifications(items);
    };

    void loadNotifications();
    const interval = window.setInterval(() => void loadNotifications(), 30000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative z-50">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative inline-flex items-center justify-center rounded-xl border border-purple-200/80 bg-white p-2 text-[#475569] shadow-xs transition-colors hover:bg-purple-50 hover:text-[#14092A]"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#6D28D9] text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-2xl shadow-purple-950/15 sm:w-96">
          {/* Dropdown Header */}
          <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/70 px-4 py-3">
            <h3 className="text-sm font-bold text-[#14092A]">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B18E6]"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-80 divide-y divide-purple-100/70 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[#64748B]">
                No notifications yet.
              </p>
            ) : notifications.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className={`flex gap-3 px-4 py-3 ${
                    item.unread ? "bg-purple-50/70" : "bg-white"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconBg} ${item.iconColor}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-[#14092A]">
                      {item.unread && (
                        <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#6D28D9]" />
                      )}
                      {item.message}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#475569]">
                      {item.time}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="border-t border-purple-100 bg-purple-50/40 px-4 py-2.5 text-center">
            <p className="text-[11px] font-medium text-[#475569]">
              {unreadCount > 0 ? (
                <>
                  <CheckCircle2 className="mr-1 inline h-3 w-3 text-[#6D28D9]" />
                  {unreadCount} unread notification{unreadCount > 1 ? "s" : ""}
                </>
              ) : notifications.length === 0 ? (
                "No notifications yet."
              ) : (
                "All caught up!"
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
