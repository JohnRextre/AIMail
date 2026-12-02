"use client";

import { useState, useRef, useEffect } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  FileSpreadsheet,
  Globe,
  KeyRound,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";

interface NotificationItem {
  id: string;
  icon: typeof Sparkles;
  iconColor: string;
  iconBg: string;
  message: string;
  time: string;
  unread: boolean;
}

const EMPLOYEE_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n-1",
    icon: Sparkles,
    iconColor: "text-[#6D28D9]",
    iconBg: "bg-purple-50",
    message: "3 new AI email drafts are ready on Pending Check.",
    time: "5 mins ago",
    unread: true,
  },
  {
    id: "n-2",
    icon: Send,
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
    message: "9:00 AM Batch finished: 10 emails sent successfully.",
    time: "2 hours ago",
    unread: true,
  },
  {
    id: "n-3",
    icon: FileSpreadsheet,
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50",
    message:
      "2 duplicate emails and 1 unsubscribed address were removed from your last upload.",
    time: "Yesterday",
    unread: true,
  },
  {
    id: "n-4",
    icon: AlertTriangle,
    iconColor: "text-red-600",
    iconBg: "bg-red-50",
    message: "1 email failed to deliver to rafael@old-domain-test.ph.",
    time: "Yesterday",
    unread: false,
  },
];

const OWNER_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "on-1",
    icon: Send,
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
    message: "9:00 AM Batch completed — 10 emails sent with 100% delivery.",
    time: "10 mins ago",
    unread: true,
  },
  {
    id: "on-2",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50",
    message:
      "2 bounced emails were added to Unsubscribes & Bounces automatically.",
    time: "1 hour ago",
    unread: true,
  },
  {
    id: "on-3",
    icon: CheckCircle2,
    iconColor: "text-[#6D28D9]",
    iconBg: "bg-purple-50",
    message:
      "Maria Santos approved 7 drafts for the 1:00 PM Batch.",
    time: "2 hours ago",
    unread: false,
  },
];

const ADMIN_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "an-1",
    icon: KeyRound,
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
    message:
      "API connection check passed: Google Gemini API and Resend are active.",
    time: "8 mins ago",
    unread: true,
  },
  {
    id: "an-2",
    icon: UserPlus,
    iconColor: "text-[#6D28D9]",
    iconBg: "bg-purple-50",
    message:
      "New team member access: Carlo Mendez signed in to Employee Workspace.",
    time: "1 hour ago",
    unread: true,
  },
  {
    id: "an-3",
    icon: Globe,
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
    message:
      "Domain verification active: SPF and DKIM verified for fsudolab.com.",
    time: "Yesterday",
    unread: true,
  },
  {
    id: "an-4",
    icon: ShieldCheck,
    iconColor: "text-[#6D28D9]",
    iconBg: "bg-purple-50",
    message:
      "Safety lock verified: Employee check before sending is enforced.",
    time: "2 days ago",
    unread: false,
  },
];

interface NotificationBellProps {
  role?: "employee" | "owner" | "admin";
}

export function NotificationBell({ role = "employee" }: NotificationBellProps) {
  const initialList =
    role === "admin"
      ? ADMIN_NOTIFICATIONS
      : role === "owner"
        ? OWNER_NOTIFICATIONS
        : EMPLOYEE_NOTIFICATIONS;

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialList);
  const ref = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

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
            {notifications.map((item) => {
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
