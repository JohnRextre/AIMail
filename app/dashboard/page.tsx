"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Clock,
  Filter,
  KeyRound,
  Layers,
  MailCheck,
  Send,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import {
  AdminDashboardShell,
  DashboardShell,
  OwnerDashboardShell,
} from "@/components/dashboard/DashboardShell";
import { DashboardOverviewTab } from "@/components/dashboard/DashboardOverviewTab";
import { CampaignSetupTab } from "@/components/dashboard/CampaignSetupTab";
import { PendingCheckTab } from "@/components/dashboard/PendingCheckTab";
import { SavedContactListsTab } from "@/components/dashboard/SavedContactListsTab";
import { SavedLibraryTab } from "@/components/dashboard/SavedLibraryTab";
import { QueueLogsTab } from "@/components/dashboard/QueueLogsTab";
import { QueueTab } from "@/components/dashboard/QueueTab";
import { LeadDiscoveryTab } from "@/components/dashboard/LeadDiscoveryTab";
import { SettingsTab } from "@/components/dashboard/SettingsTab";
import { ProfileTab, type EmployeeProfile } from "@/components/dashboard/ProfileTab";
import type { AccountActivity } from "@/components/dashboard/types";
import { ReportsTab } from "@/components/dashboard/ReportsTab";
import { OwnerOverviewTab } from "@/components/dashboard/owner/OwnerOverviewTab";
import { OwnerCampaignsTab } from "@/components/dashboard/owner/OwnerCampaignsTab";
import { OwnerActivityLogsTab } from "@/components/dashboard/owner/OwnerActivityLogsTab";
import { OwnerSendQueueTab } from "@/components/dashboard/owner/OwnerSendQueueTab";
import { OwnerUnsubscribesTab } from "@/components/dashboard/owner/OwnerUnsubscribesTab";
import { OwnerReportsTab } from "@/components/dashboard/owner/OwnerReportsTab";
import { OwnerProfileTab, type OwnerProfileData } from "@/components/dashboard/owner/OwnerProfileTab";
import { OwnerSettingsTab } from "@/components/dashboard/owner/OwnerSettingsTab";
import {
  AdminUserInviteDialog,
  AdminUsersTab,
} from "@/components/dashboard/admin/AdminUsersTab";
import { AdminApiDomainTab } from "@/components/dashboard/admin/AdminApiDomainTab";
import { AdminAuditLogTab } from "@/components/dashboard/admin/AdminAuditLogTab";
import { AdminSettingsTab } from "@/components/dashboard/admin/AdminSettingsTab";
import { AdminUnsubscribedTab } from "@/components/dashboard/admin/AdminUnsubscribedTab";
import { AdminProfileTab, type AdminProfileData } from "@/components/dashboard/admin/AdminProfileTab";
import { AdminOverviewCards } from "@/components/dashboard/admin/AdminOverviewCards";
import {
  INITIAL_AI_SETTINGS,
  SAMPLE_CONTACTS,
  SAMPLE_FILTERED_CONTACTS,
  type AdminBlockedContact,
  type AdminAuditEvent,
  type AdminTab,
  type AdminUserAccount,
  type AISettings,
  type CampaignPreset,
  type ContactRow,
  type DashboardTab,
  type DraftAttachment,
  type CompanyProfileAttachment,
  type DraftItem,
  type FilteredContactRow,
  type OwnerCampaignItem,
  type OwnerPendingDraftItem,
  type OwnerAccountActivity,
  type OwnerTab,
  type UnsubscribeItem,
  type QueueLogItem,
  type SavedContactList,
  type SavedEmailItem,
} from "@/components/dashboard/types";
import { normalizeCampaignOptions } from "@/lib/campaign-options";
import {
  loadSignedInProfile,
  signOut,
  changeSignedInPassword,
  updateEmployeeProfile,
  updateEmployeeProfilePhoto,
  type SignedInProfile,
} from "@/lib/supabase/auth";
import {
  createCampaignPreset,
  deleteCampaignPreset,
  fetchCampaignPresets,
  fetchSelectedContactListId,
  renameCampaignPreset,
  saveSelectedContactListId,
} from "@/lib/supabase/campaign-setup";
import {
  fetchTeamMembers,
  removeTeamMember,
  sendTeamInvite,
} from "@/lib/supabase/invites";
import { updateTeamMember } from "@/lib/supabase/invites";
import {
  addListContact,
  createSavedContactList,
  deleteFilteredContact,
  deleteSavedContactList,
  fetchSavedContactLists,
  removeListContact,
  renameSavedContactList,
  restoreFilteredContact,
  updateListContact,
} from "@/lib/supabase/contact-lists";
import {
  createQueueLogs,
  deleteQueueLog,
  fetchAccountActivity,
  fetchAdminAuditEvents,
  fetchOwnerWorkActivity,
  fetchQueueLogs,
  recordAccountActivity,
  recordAdminAuditEvent,
  updateQueueLogContent,
  updateQueueLogStatus,
} from "@/lib/supabase/activity";
import {
  createSavedEmail,
  deleteSavedEmail,
  fetchSavedEmails,
  saveSavedEmailOnce,
  updateSavedEmail,
} from "@/lib/supabase/saved-emails";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import { fetchOwnerWorkspaceData } from "@/lib/supabase/owner";
import {
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_DRAFT_ATTACHMENT_SIZE,
  isAllowedAttachment,
} from "@/lib/campaign-defaults";


function useDashboardTab<T extends string>(defaultTab: T, tabs: readonly T[]) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeTab = tabs.find((tab) => tab === requestedTab) ?? defaultTab;
  const setActiveTab = (tab: T) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === defaultTab) params.delete("tab");
    else params.set("tab", tab);
    const query = params.toString();
    router.push(query ? `/dashboard?${query}` : "/dashboard", { scroll: false });
  };
  return [activeTab, setActiveTab] as const;
}

function getSharedCampaignSettings(settings: AISettings) {
  const sharedSettings: Partial<AISettings> = { ...settings };
  delete sharedSettings.companyName;
  delete sharedSettings.companyDescription;
  delete sharedSettings.companyWebsite;
  delete sharedSettings.companyPortfolioWebsite;
  return sharedSettings;
}

// ─── Owner Workspace ──────────────────────────────────────────────────────────

function OwnerDashboardContent({
  roleLabel,
  onSignOut,
  initialProfile,
}: {
  roleLabel: string;
  onSignOut: () => void;
  initialProfile?: SignedInProfile;
}) {

  const [activeTab, setActiveTab] = useDashboardTab<OwnerTab>("overview", [
    "overview",
    "campaigns",
    "queue",
    "sendQueue",
    "bounces",
    "team",
    "reports",
    "profile",
    "settings",
  ]);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfileData>({
    firstName: initialProfile?.firstName ?? "",
    lastName: initialProfile?.lastName ?? "",
    name: initialProfile?.fullName ?? "Signed in",
    title: initialProfile?.title ?? "",
    phone: initialProfile?.phone ?? "",
    email: initialProfile?.email ?? "",
    photo: initialProfile?.photo ?? null,
  });
  const [ownerTeam, setOwnerTeam] = useState<AdminUserAccount[]>([]);
  const [ownerCampaigns, setOwnerCampaigns] = useState<OwnerCampaignItem[]>([]);
  const [ownerQueueLogs, setOwnerQueueLogs] = useState<QueueLogItem[]>([]);
  const [ownerActivityEvents, setOwnerActivityEvents] = useState<OwnerAccountActivity[]>([]);
  const [ownerActivityLoading, setOwnerActivityLoading] = useState(true);
  const [ownerActivityError, setOwnerActivityError] = useState<string | null>(null);
  const [ownerBlockedContacts, setOwnerBlockedContacts] = useState<UnsubscribeItem[]>([]);
  const [ownerPendingDrafts, setOwnerPendingDrafts] = useState<OwnerPendingDraftItem[]>([]);
  const [ownerSendQueueSection, setOwnerSendQueueSection] = useState<"queued" | "pending">("queued");
  const [ownerDataLoading, setOwnerDataLoading] = useState(true);
  const [ownerDataError, setOwnerDataError] = useState<string | null>(null);
  const [openInviteOnTeam, setOpenInviteOnTeam] = useState(false);

  const recordOwnerActivity = async (action: string, detail: string) => {
    try {
      await recordAccountActivity(action, detail);
      setOwnerActivityEvents(await fetchOwnerWorkActivity());
      setOwnerActivityError(null);
    } catch (error) {
      console.error("Could not save owner activity.", error);
      setOwnerActivityError(
        error instanceof Error ? error.message : "Could not save owner activity."
      );
    }
  };

  useEffect(() => {
    let active = true;
    fetchTeamMembers()
      .then((members) => {
        if (active) setOwnerTeam(members.filter((member) => member.role !== "System Admin"));
      })
      .catch(() => {
        if (active) setOwnerTeam([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadOwnerActivity = () => {
      void fetchOwnerWorkActivity()
        .then((activity) => {
          if (!active) return;
          setOwnerActivityEvents(activity);
          setOwnerActivityError(null);
        })
        .catch((error: Error) => {
          if (!active) return;
          console.error("Could not load workspace work activity.", error);
          setOwnerActivityError(error.message);
        })
        .finally(() => {
          if (active) setOwnerActivityLoading(false);
        });
    };

    loadOwnerActivity();
    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel("owner-work-activity-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "account_activity" }, loadOwnerActivity)
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadOwnerData = () => fetchOwnerWorkspaceData()
      .then((data) => {
        if (!active) return;
        setOwnerCampaigns(data.campaigns);
        setOwnerQueueLogs(data.queueLogs);
        setOwnerBlockedContacts(data.blockedContacts);
        setOwnerPendingDrafts(data.pendingDrafts);
        setOwnerDataError(null);
      })
      .catch((error: Error) => {
        console.error("Could not load owner workspace data.", error);
        if (active) setOwnerDataError(error.message);
      })
      .finally(() => {
        if (active) setOwnerDataLoading(false);
      });
    void loadOwnerData();

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel("owner-workspace-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "campaigns" }, () => void loadOwnerData())
      .on("postgres_changes", { event: "*", schema: "public", table: "drafts" }, () => void loadOwnerData())
      .on("postgres_changes", { event: "*", schema: "public", table: "queue_items" }, () => void loadOwnerData())
      .on("postgres_changes", { event: "*", schema: "public", table: "blocked_contacts" }, () => void loadOwnerData())
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => void loadOwnerData())
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const handleOwnerTabChange = (tab: OwnerTab) => {
    if (tab !== "team") setOpenInviteOnTeam(false);
    if (tab === "sendQueue") setOwnerSendQueueSection("queued");
    setActiveTab(tab);
  };

  const handleOwnerInvite = () => {
    setOpenInviteOnTeam(true);
    setActiveTab("team");
  };

  const handleOwnerOpenPendingReviews = () => {
    setOwnerSendQueueSection("pending");
    setActiveTab("sendQueue");
  };

  const handleOwnerSaveUser = async (
    payload: Omit<AdminUserAccount, "id">,
    editId?: string
  ) => {
    if (editId) {
      try {
        await updateTeamMember({ ...payload, id: editId });
        setOwnerTeam((previous) =>
          previous.map((user) => (user.id === editId ? { ...payload, id: editId } : user))
        );
        await recordOwnerActivity(
          "Employee access updated",
          `Updated workspace access for ${payload.name}.`
        );
      } catch (error) {
        console.error("Could not update team member.", error);
      }
      return;
    }
    setOwnerTeam((previous) => [{ ...payload, id: `owner-user-${Date.now()}` }, ...previous]);
    await recordOwnerActivity("Employee invited", `Invited ${payload.name} to the workspace.`);
    void fetchTeamMembers()
      .then((members) => setOwnerTeam(members.filter((member) => member.role !== "System Admin")))
      .catch(() => undefined);
  };

  const handleOwnerToggleUserStatus = async (id: string) => {
    const current = ownerTeam.find((user) => user.id === id);
    if (!current) return;
    const nextStatus = current.status === "Active" ? "Disabled" : "Active";
    try {
      await updateTeamMember({ ...current, status: nextStatus });
      setOwnerTeam((previous) =>
        previous.map((user) =>
          user.id === id ? { ...user, status: nextStatus } : user
        )
      );
      await recordOwnerActivity(
        "Employee access updated",
        `Changed workspace access for ${current.name} to ${nextStatus}.`
      );
    } catch (error) {
      console.error("Could not update team status.", error);
    }
  };

  const handleOwnerRemoveUser = async (id: string) => {
    const member = ownerTeam.find((user) => user.id === id);
    try {
      await removeTeamMember(id);
      setOwnerTeam((previous) => previous.filter((user) => user.id !== id));
      await recordOwnerActivity(
        "Employee removed",
        member ? `Removed ${member.name} from the workspace.` : "Removed an employee from the workspace."
      );
    } catch (error) {
      console.error("Could not remove team member.", error);
    }
  };

  const handleOwnerSaveProfile = async (
    nextProfile: OwnerProfileData,
    photoFile: File | null,
    photoRemoved: boolean
  ) => {
    const saved = await updateEmployeeProfile({
      firstName: nextProfile.firstName,
      lastName: nextProfile.lastName,
      employeeId: "",
      phone: nextProfile.phone,
      department: "Executive",
      title: nextProfile.title,
      photoFile,
      photoRemoved,
    });
    setOwnerProfile({
      ...nextProfile,
      name: `${nextProfile.firstName.trim()} ${nextProfile.lastName.trim()}`.trim(),
      photo: saved.photo ?? (photoRemoved ? null : nextProfile.photo),
    });
    await recordOwnerActivity("Owner profile updated", "Updated owner profile details.");
  };

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  const totalSentWeek = ownerQueueLogs.filter((log) => {
    if (log.status !== "Sent") return false;
    const sentAt = new Date(log.sortAt ?? log.timestamp ?? "");
    return !Number.isNaN(sentAt.getTime()) && sentAt >= weekStart;
  }).length;
  const activeCampaigns = ownerCampaigns.filter(
    (c) => c.status === "Running"
  ).length;
  const waitingForCheck = ownerPendingDrafts.length;
  const unsubTotal = ownerBlockedContacts.length;

  const ownerTabTitle: Record<OwnerTab, string> = {
    overview: "Overview",
    campaigns: "Active Campaigns",
    queue: "Activity Logs",
    sendQueue: "Send Queue",
    bounces: "Unsubscribes & Bounces",
    team: "Team & Invites",
    reports: "Reports",
    profile: "My Profile",
    settings: "Settings",
  };

  return (
    <OwnerDashboardShell
      activeTab={activeTab}
      onTabChange={handleOwnerTabChange}
      roleLabel={roleLabel}
      headerTitle={ownerTabTitle[activeTab]}
      profileName={ownerProfile.name}
      profilePhoto={ownerProfile.photo}
      onSignOut={onSignOut}
    >
      {(ownerDataLoading || ownerDataError) && (
        <div
          role={ownerDataError ? "alert" : "status"}
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            ownerDataError
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-purple-200 bg-purple-50 text-[#6D28D9]"
          }`}
        >
          {ownerDataLoading
            ? "Loading live owner workspace data..."
            : `Could not load live owner data: ${ownerDataError}`}
        </div>
      )}
      {ownerActivityError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not sync owner and employee activity: {ownerActivityError}
        </div>
      )}
      {/* Owner overview summary */}
      {activeTab === "overview" && <FadeIn delay={0}>
        <div className="mb-6 space-y-4 sm:space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6D28D9]">Outreach command center</p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#14092A] sm:text-2xl">Good to see you, {ownerProfile.firstName}</h2>
              <p className="mt-1 text-sm text-[#64748B]">Here&apos;s the shape of your outreach today.</p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {ownerDataLoading
                ? "Loading operations"
                : ownerDataError
                  ? "Data unavailable"
                  : activeCampaigns > 0
                    ? "Operations active"
                    : "No active campaigns"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <button type="button" onClick={() => setActiveTab("queue")} className="relative w-full overflow-hidden rounded-[1.35rem] border border-[#38205F] bg-[#1B1030] p-4 text-left text-white shadow-[0_12px_30px_rgba(27,16,48,0.16)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(27,16,48,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 sm:p-5">
            <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full bg-purple-500/20 blur-2xl" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-purple-200 sm:text-xs">
                Total Sent This Week
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <Send className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {totalSentWeek}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-300">
              <span className="font-semibold">Live</span> queue results
            </p>
          </button>

          <button type="button" onClick={() => setActiveTab("campaigns")} className="w-full rounded-[1.35rem] border border-[#E9E3F1] bg-white/90 p-4 text-left shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-[0_14px_28px_rgba(20,9,42,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#64748B] sm:text-xs">
                Active Campaigns
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#14092A] sm:text-3xl">
              {activeCampaigns}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">Running now</p>
          </button>

          <button type="button" onClick={handleOwnerOpenPendingReviews} className="w-full rounded-[1.35rem] border border-[#E9E3F1] bg-white/90 p-4 text-left shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-[0_14px_28px_rgba(20,9,42,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#64748B] sm:text-xs">
                Waiting for Check
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#14092A] sm:text-3xl">
              {waitingForCheck}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Needs employee review
            </p>
          </button>

          <button type="button" onClick={() => setActiveTab("bounces")} className="w-full rounded-[1.35rem] border border-[#E9E3F1] bg-white/90 p-4 text-left shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_28px_rgba(20,9,42,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#64748B] sm:text-xs">
                Unsubscribes & Bounces
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <UserX className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#14092A] sm:text-3xl">
              {unsubTotal}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Auto-blocked from future sends
            </p>
          </button>
          </div>
        </div>
      </FadeIn>}

      {/* Active Tab Content */}
      <FadeIn delay={100}>
        {activeTab === "overview" && (
          <OwnerOverviewTab
            onTabChange={handleOwnerTabChange}
            onInviteEmployee={handleOwnerInvite}
            onOpenPendingReviews={handleOwnerOpenPendingReviews}
            queueLogs={ownerQueueLogs}
            campaigns={ownerCampaigns}
            pendingDrafts={ownerPendingDrafts}
            blockedCount={ownerBlockedContacts.length}
            workActivity={ownerActivityEvents}
          />
        )}
        {activeTab === "campaigns" && <OwnerCampaignsTab campaigns={ownerCampaigns} />}
        {activeTab === "queue" && (
          <OwnerActivityLogsTab
            logs={ownerQueueLogs}
            workActivity={ownerActivityEvents}
            workActivityLoading={ownerActivityLoading}
            workActivityError={ownerActivityError}
          />
        )}
        {activeTab === "sendQueue" && (
          <OwnerSendQueueTab
            key={ownerSendQueueSection}
            queuedItems={ownerQueueLogs.filter((log) => log.status === "Approved / Queued")}
            pendingDrafts={ownerPendingDrafts}
            initialSection={ownerSendQueueSection}
          />
        )}
        {activeTab === "bounces" && (
          <OwnerUnsubscribesTab blockedContacts={ownerBlockedContacts} />
        )}
        {activeTab === "team" && (
          <AdminUsersTab
            ownerView
            users={ownerTeam}
            onSaveUser={handleOwnerSaveUser}
            onToggleUserStatus={handleOwnerToggleUserStatus}
            onRemoveUser={handleOwnerRemoveUser}
            openInviteOnMount={openInviteOnTeam}
            onInitialInviteHandled={() => setOpenInviteOnTeam(false)}
          />
        )}
        {activeTab === "reports" && (
          <OwnerReportsTab
            campaigns={ownerCampaigns}
            queueLogs={ownerQueueLogs}
            isLoading={ownerDataLoading}
          />
        )}
        {activeTab === "profile" && (
          <OwnerProfileTab
            profile={ownerProfile}
            onSave={handleOwnerSaveProfile}
            onChangePassword={changeSignedInPassword}
          />
        )}
        {activeTab === "settings" && (
          <OwnerSettingsTab onRecordActivity={recordOwnerActivity} />
        )}
      </FadeIn>
    </OwnerDashboardShell>
  );
}

// ─── Employee Workspace ───────────────────────────────────────────────────────

function EmployeeDashboardContent({
  roleLabel,
  onSignOut,
  initialProfile,
}: {
  roleLabel: string;
  onSignOut: () => void;
  initialProfile: EmployeeProfile;
}) {

  const [activeTab, setActiveTab] = useDashboardTab<DashboardTab>("dashboard", ["dashboard", "setup", "leads", "pending", "library", "queue", "logs", "settings", "reports", "profile"]);
  const [librarySection, setLibrarySection] = useState<"emails" | "contacts">("emails");
  const [profile, setProfile] = useState<EmployeeProfile>(initialProfile);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<
    FilteredContactRow[]
  >([]);
  const [activeContactListName, setActiveContactListName] = useState<
    string | null
  >(null);
  const [activeContactListId, setActiveContactListId] = useState<string | null>(null);
  const contactListTouched = useRef(false);
  const [savedContactLists, setSavedContactLists] = useState<
    SavedContactList[]
  >([]);
  const [settings, setSettings] = useState<AISettings>(INITIAL_AI_SETTINGS);
  const [ownerCompanyProfile, setOwnerCompanyProfile] = useState({
    companyName: INITIAL_AI_SETTINGS.companyName,
    companyDescription: INITIAL_AI_SETTINGS.companyDescription,
    companyWebsite: INITIAL_AI_SETTINGS.companyWebsite,
    companyPortfolioWebsite: INITIAL_AI_SETTINGS.companyPortfolioWebsite,
  });
  const [defaultSendingTimes, setDefaultSendingTimes] = useState(INITIAL_AI_SETTINGS.sendingTimes);
  const [savedSettingsSnapshot, setSavedSettingsSnapshot] = useState(
    JSON.stringify(getSharedCampaignSettings(INITIAL_AI_SETTINGS))
  );
  const [hasSavedSettings, setHasSavedSettings] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsLastSavedAt, setSettingsLastSavedAt] = useState<string | null>(null);
  const settingsTouched = useRef(false);
  const [campaignPresets, setCampaignPresets] = useState<CampaignPreset[]>([]);
  const [selectedCampaignPresetId, setSelectedCampaignPresetId] = useState("");
  const [campaignPresetsLoading, setCampaignPresetsLoading] = useState(true);
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [attachmentsAvailable, setAttachmentsAvailable] = useState(true);
  const [richTextAvailable, setRichTextAvailable] = useState(true);
  const [companyProfiles, setCompanyProfiles] = useState<CompanyProfileAttachment[]>([]);
  const [companyProfilesAvailable, setCompanyProfilesAvailable] = useState(true);
  const [savedEmails, setSavedEmails] = useState<SavedEmailItem[]>([]);
  const [savedEmailsLoading, setSavedEmailsLoading] = useState(true);
  const [emailCategories, setEmailCategories] = useState<string[]>([
    "Website & System Offer",
    "Follow-Up",
    "Partnership",
    "Clinics & Services",
    "Retail & Stores",
  ]);
  const [accountActivity, setAccountActivity] = useState<AccountActivity[]>([]);
  const [queueLogs, setQueueLogs] =
    useState<QueueLogItem[]>([]);
  const [sentTodayCount, setSentTodayCount] = useState<number>(24);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  const settingsAreDirty =
    JSON.stringify(getSharedCampaignSettings(settings)) !== savedSettingsSnapshot;
  const handleUpdateSettings = (nextSettings: AISettings) => {
    settingsTouched.current = true;
    setSettings({
      ...nextSettings,
      companyPortfolioWebsite:
        nextSettings.companyPortfolioWebsite ?? ownerCompanyProfile.companyPortfolioWebsite,
    });
  };

  useEffect(() => {
    let active = true;
    const loadContactListState = async () => {
      const [lists, selectedListId] = await Promise.all([
        fetchSavedContactLists().catch((error: Error) => { if (active) showToast(error.message); return null; }),
        fetchSelectedContactListId().catch((error: Error) => { if (active) showToast(error.message); return undefined; }),
      ]);
      if (!active) return;
      if (lists) setSavedContactLists(lists);
      if (!contactListTouched.current && selectedListId && lists) {
        const selectedList = lists.find((list) => list.id === selectedListId);
        if (selectedList) {
          setActiveContactListId(selectedList.id);
          setContacts(selectedList.contacts);
          setFilteredContacts(selectedList.filteredContacts);
          setActiveContactListName(selectedList.name);
        } else void saveSelectedContactListId(null).catch((error: Error) => { if (active) showToast(error.message); });
      }
    };
    void loadContactListState();
    fetchCampaignPresets().then((presets) => { if (active) setCampaignPresets(presets); }).catch((error: Error) => { if (active) showToast(error.message); }).finally(() => { if (active) setCampaignPresetsLoading(false); });
    fetch("/api/lead-discovery/settings")
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          enabled?: boolean;
          aiSettings?: Partial<AISettings> | null;
          ownerCompanyProfile?: {
            companyName?: string;
            description?: string;
            website?: string;
            portfolioWebsite?: string;
          };
          hasSavedSettings?: boolean;
          location?: string;
          industry?: string;
          timeZone?: string;
          dailyLimit?: number;
          defaultSendingTimes?: string | null;
          updatedAt?: string | null;
          companyProfiles?: CompanyProfileAttachment[];
          companyProfilesAvailable?: boolean;
        };
        if (!response.ok) throw new Error(data.error || "Could not load Lead Discovery settings.");
        if (!active) return;
        const aiSettings = data.aiSettings ?? {};
        const companyProfile = {
          companyName: data.ownerCompanyProfile?.companyName ?? INITIAL_AI_SETTINGS.companyName,
          companyDescription: data.ownerCompanyProfile?.description ?? INITIAL_AI_SETTINGS.companyDescription,
          companyWebsite: data.ownerCompanyProfile?.website ?? INITIAL_AI_SETTINGS.companyWebsite,
          companyPortfolioWebsite:
            data.ownerCompanyProfile?.portfolioWebsite ?? INITIAL_AI_SETTINGS.companyPortfolioWebsite,
        };
        setOwnerCompanyProfile(companyProfile);
        const workspaceSendingTimes =
          typeof data.defaultSendingTimes === "string" && data.defaultSendingTimes.trim()
            ? data.defaultSendingTimes
            : INITIAL_AI_SETTINGS.sendingTimes;
        setDefaultSendingTimes(workspaceSendingTimes);
        const requestedDraftCount =
          aiSettings.draftCount ?? data.dailyLimit ?? INITIAL_AI_SETTINGS.draftCount;
        const loadedSettings: AISettings = {
          ...INITIAL_AI_SETTINGS,
          ...aiSettings,
          ...companyProfile,
          sendingTimes:
            typeof aiSettings.sendingTimes === "string" && aiSettings.sendingTimes.trim()
              ? aiSettings.sendingTimes
              : workspaceSendingTimes,
          campaignGoalOptions: normalizeCampaignOptions(
            aiSettings.campaignGoalOptions,
            INITIAL_AI_SETTINGS.campaignGoalOptions,
            typeof aiSettings.goal === "string"
              ? aiSettings.goal
              : INITIAL_AI_SETTINGS.goal
          ),
          writingToneOptions: normalizeCampaignOptions(
            aiSettings.writingToneOptions,
            INITIAL_AI_SETTINGS.writingToneOptions,
            typeof aiSettings.tone === "string"
              ? aiSettings.tone
              : INITIAL_AI_SETTINGS.tone
          ),
          companyPortfolioWebsite:
            typeof aiSettings.companyPortfolioWebsite === "string"
              ? aiSettings.companyPortfolioWebsite
              : companyProfile.companyPortfolioWebsite,
          draftCount: Number.isInteger(requestedDraftCount)
            ? Math.min(5, Math.max(1, requestedDraftCount))
            : INITIAL_AI_SETTINGS.draftCount,
          leadDiscoveryEnabled: data.enabled ?? INITIAL_AI_SETTINGS.leadDiscoveryEnabled,
          leadDiscoveryLocation: data.location ?? INITIAL_AI_SETTINGS.leadDiscoveryLocation,
          leadDiscoveryIndustry: data.industry ?? INITIAL_AI_SETTINGS.leadDiscoveryIndustry,
          leadDiscoveryTimezone: data.timeZone ?? INITIAL_AI_SETTINGS.leadDiscoveryTimezone,
        };
        const persistedSettings = {
          ...loadedSettings,
          draftCount: Math.min(
            5,
            Math.max(1, data.dailyLimit ?? INITIAL_AI_SETTINGS.draftCount)
          ),
        };
        if (!settingsTouched.current) setSettings(loadedSettings);
        setCompanyProfiles(data.companyProfiles ?? []);
        setCompanyProfilesAvailable(data.companyProfilesAvailable !== false);
        setSavedSettingsSnapshot(JSON.stringify(getSharedCampaignSettings(persistedSettings)));
        setHasSavedSettings(data.hasSavedSettings === true);
        setSettingsLastSavedAt(data.hasSavedSettings ? data.updatedAt ?? null : null);
        setSettingsLoaded(true);
      })
      .catch((loadError: Error) => {
        if (active) { showToast(loadError.message); setSettingsLoaded(true); }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/leads/pending")
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          drafts?: DraftItem[];
          attachmentsAvailable?: boolean;
          richTextAvailable?: boolean;
        };
        if (!response.ok) throw new Error(data.error || "Could not load pending drafts.");
        if (!active) return;
        setDrafts(data.drafts ?? []);
        setAttachmentsAvailable(data.attachmentsAvailable !== false);
        setRichTextAvailable(data.richTextAvailable !== false);
      })
      .catch((loadError: Error) => {
        if (active) showToast(loadError.message);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    fetchSavedEmails()
      .then((emails) => {
        if (active) {
          setSavedEmails((previous) => {
            const existingIds = new Set(previous.map((email) => email.id));
            return [...previous, ...emails.filter((email) => !existingIds.has(email.id))];
          });
        }
      })
      .catch((loadError: Error) => {
        if (active) showToast(loadError.message);
      })
      .finally(() => {
        if (active) setSavedEmailsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchQueueLogs()
      .then((logs) => {
        if (active) {
          setQueueLogs((previous) => {
            const existingIds = new Set(previous.map((log) => log.id));
            return [...previous, ...logs.filter((log) => !existingIds.has(log.id))];
          });
        }
      })
      .catch((loadError: Error) => {
        if (active) showToast(loadError.message);
      });
    fetchAccountActivity()
      .then((activity) => {
        if (active) {
          setAccountActivity((previous) => {
            const existingIds = new Set(previous.map((event) => event.id));
            return [...previous, ...activity.filter((event) => !existingIds.has(event.id))];
          });
        }
      })
      .catch((loadError: Error) => {
        if (active) showToast(loadError.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const recordActivity = async (action: string, detail: string) => {
    try {
      const activity = await recordAccountActivity(action, detail);
      setAccountActivity((previous) => [activity, ...previous]);
    } catch (activityError) {
      const message = activityError instanceof Error
        ? activityError.message
        : "Could not record this account event.";
      console.error("Could not save account activity.", activityError);
      showToast(message);
    }
  };

  const handleSaveEmployeeProfile = async (nextProfile: EmployeeProfile) => {
    const saved = await updateEmployeeProfile(nextProfile);
    const savedProfile: EmployeeProfile = {
      ...nextProfile,
      employeeId: saved.employeeId,
      photo: saved.photo,
      photoPath: saved.photoPath,
      photoError: saved.photoError,
      photoFile: null,
      photoRemoved: false,
    };
    setProfile(savedProfile);
    return { profile: savedProfile, warnings: saved.warnings };
  };

  const handleSaveEmployeePhoto = async (file: File) => {
    const saved = await updateEmployeeProfilePhoto(file);
    setProfile((current) => ({
      ...current,
      photo: saved.photo,
      photoPath: saved.photoPath,
      photoError: saved.photoError,
      photoFile: null,
      photoRemoved: false,
    }));
    return saved;
  };

  const rememberContactList = (listId: string | null) => {
    contactListTouched.current = true;
    setActiveContactListId(listId);
    void saveSelectedContactListId(listId).catch((saveError: Error) => {
      showToast(saveError.message);
    });
  };

  const handleLoadSampleContacts = (fileName?: string) => {
    setContacts(SAMPLE_CONTACTS);
    setFilteredContacts(SAMPLE_FILTERED_CONTACTS);
    setActiveContactListName(fileName ?? "fsudolab_leads_sample.csv");
    rememberContactList(null);
    showToast("Sample FSudoLab leads loaded and cleaned.");
  };

  const handleImportContactList = (
    fileName: string,
    importedContacts: ContactRow[],
    importedFilteredContacts: FilteredContactRow[]
  ) => {
    setContacts(importedContacts);
    setFilteredContacts(importedFilteredContacts);
    setActiveContactListName(fileName);
    rememberContactList(null);
    showToast(
      `Imported ${importedContacts.length} contacts and filtered ${importedFilteredContacts.length} duplicate emails.`
    );
  };

  const handleLoadSavedContactList = (list: SavedContactList) => {
    setContacts(list.contacts);
    setFilteredContacts(list.filteredContacts);
    setActiveContactListName(list.name);
    rememberContactList(list.id);
    showToast(
      `Loaded "${list.name}" (${list.contacts.length} valid contacts).`
    );
  };

  const handleSaveContactList = async (name: string) => {
    if (contacts.length === 0) return;
    const cleanName = name.trim() || `Contact_List_${Date.now()}.csv`;
    try {
      const newList = await createSavedContactList(cleanName, contacts, filteredContacts);
      setSavedContactLists((prev) => [newList, ...prev.filter((item) => item.id !== newList.id)]);
      setActiveContactListName(cleanName);
      setActiveContactListId(newList.id);
      await recordActivity(
        "Contact list saved",
        `Saved "${cleanName}" with ${contacts.length} contacts.`
      );
      try {
        await saveSelectedContactListId(newList.id);
        showToast(`Contact list saved and remembered for next time.`);
      } catch (preferenceError) {
        showToast(`Contact list saved, but could not remember it: ${preferenceError instanceof Error ? preferenceError.message : "unknown error"}`);
      }
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save the contact list.");
    }
  };

  const handleDeleteSavedContactList = async (id: string) => {
    try {
      await deleteSavedContactList(id);
      const deletedList = savedContactLists.find((list) => list.id === id);
      setSavedContactLists((prev) => prev.filter((item) => item.id !== id));
      if (activeContactListId === id) {
        setActiveContactListId(null);
        setActiveContactListName(null);
        setContacts([]);
        setFilteredContacts([]);
        void saveSelectedContactListId(null).catch((saveError: Error) => showToast(saveError.message));
      }
      await recordActivity(
        "Contact list deleted",
        deletedList ? `Deleted "${deletedList.name}".` : "Deleted a saved contact list."
      );
      showToast("Deleted saved contact list.");
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : "Could not delete the contact list.");
    }
  };

  const handleRenameSavedContactList = async (id: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const existing = savedContactLists.find((list) => list.id === id);
    try {
      await renameSavedContactList(id, trimmed);
      setSavedContactLists((prev) =>
        prev.map((item) => (item.id === id ? { ...item, name: trimmed } : item))
      );
      if (existing && activeContactListName === existing.name) {
        setActiveContactListName(trimmed);
      }
      await recordActivity(
        "Contact list renamed",
        existing ? `Renamed "${existing.name}" to "${trimmed}".` : `Renamed a contact list to "${trimmed}".`
      );
      showToast(`Renamed list to "${trimmed}".`);
    } catch (renameError) {
      showToast(renameError instanceof Error ? renameError.message : "Could not rename the contact list.");
    }
  };

  const handleAddSavedListContact = async (
    listId: string,
    newContact: Omit<ContactRow, "id">
  ) => {
    try {
      const targetList = savedContactLists.find((list) => list.id === listId);
      const contactWithId = await addListContact(listId, newContact);
      setSavedContactLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? { ...list, contacts: [contactWithId, ...list.contacts] }
            : list
        )
      );
      showToast(`Added ${newContact.name} to saved list.`);
      await recordActivity(
        "Contact added to list",
        targetList ? `Added a contact to "${targetList.name}".` : "Added a contact to a saved list."
      );
    } catch (addError) {
      showToast(addError instanceof Error ? addError.message : "Could not add the contact.");
    }
  };

  const handleUpdateSavedListContact = async (
    listId: string,
    contactId: string,
    updates: Partial<ContactRow>
  ) => {
    try {
      const targetList = savedContactLists.find((list) => list.id === listId);
      await updateListContact(contactId, updates);
      setSavedContactLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? {
                ...list,
                contacts: list.contacts.map((contact) =>
                  contact.id === contactId ? { ...contact, ...updates } : contact
                ),
              }
            : list
        )
      );
      showToast("Contact updated.");
      await recordActivity(
        "Contact updated in list",
        targetList ? `Updated a contact in "${targetList.name}".` : "Updated a contact in a saved list."
      );
    } catch (updateError) {
      showToast(updateError instanceof Error ? updateError.message : "Could not update the contact.");
    }
  };

  const handleRemoveSavedListContact = async (
    listId: string,
    contactId: string,
    reason: FilteredContactRow["reason"]
  ) => {
    const targetList = savedContactLists.find((list) => list.id === listId);
    const target = targetList?.contacts.find((contact) => contact.id === contactId);
    if (!target) return;

    try {
      const filtered = await removeListContact(contactId, listId, target, reason);
      setSavedContactLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? {
                ...list,
                contacts: list.contacts.filter((contact) => contact.id !== contactId),
                filteredContacts: [filtered, ...list.filteredContacts],
              }
            : list
        )
      );
      showToast(`Removed ${target.name} (${reason}).`);
      await recordActivity(
        "Contact removed from list",
        targetList ? `Removed a contact from "${targetList.name}" (${reason}).` : `Removed a contact from a saved list (${reason}).`
      );
    } catch (removeError) {
      showToast(removeError instanceof Error ? removeError.message : "Could not remove the contact.");
    }
  };

  const handleRestoreSavedListFilteredContact = async (
    listId: string,
    filteredId: string
  ) => {
    const targetList = savedContactLists.find((list) => list.id === listId);
    const target = targetList?.filteredContacts.find((contact) => contact.id === filteredId);
    if (!target) return;

    try {
      const restored = await restoreFilteredContact(filteredId, listId, target);
      setSavedContactLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? {
                ...list,
                filteredContacts: list.filteredContacts.filter(
                  (contact) => contact.id !== filteredId
                ),
                contacts: [restored, ...list.contacts],
              }
            : list
        )
      );
      showToast(`Restored ${target.name} to valid contacts.`);
      await recordActivity(
        "Filtered contact restored",
        targetList ? `Restored a filtered contact to "${targetList.name}".` : "Restored a filtered contact to a saved list."
      );
    } catch (restoreError) {
      showToast(restoreError instanceof Error ? restoreError.message : "Could not restore the contact.");
    }
  };

  const handleDeleteSavedListFilteredContact = async (
    listId: string,
    filteredId: string
  ) => {
    const targetList = savedContactLists.find((list) => list.id === listId);
    const target = targetList?.filteredContacts.find((contact) => contact.id === filteredId);
    try {
      await deleteFilteredContact(filteredId);
      setSavedContactLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? {
                ...list,
                filteredContacts: list.filteredContacts.filter(
                  (contact) => contact.id !== filteredId
                ),
              }
            : list
        )
      );
      if (target) {
        showToast(`Deleted ${target.name} from filtered list.`);
        await recordActivity(
          "Filtered contact deleted",
          targetList ? `Deleted a filtered contact from "${targetList.name}".` : "Deleted a filtered contact from a saved list."
        );
      }
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : "Could not delete the filtered contact.");
    }
  };

  const persistLeadDiscoverySettings = async (settingsToSave: AISettings) => {
    const response = await fetch("/api/lead-discovery/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: settingsToSave.leadDiscoveryEnabled, aiSettings: settingsToSave, location: settingsToSave.leadDiscoveryLocation, industry: settingsToSave.leadDiscoveryIndustry, timeZone: settingsToSave.leadDiscoveryTimezone }),
    });
    const data = await response.json() as { error?: string; updatedAt?: string };
    if (!response.ok) throw new Error(data.error || "Could not save Lead Discovery settings.");
    if (!data.updatedAt) throw new Error("Campaign settings saved without a save timestamp.");
    return data.updatedAt;
  };

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      const updatedAt = await persistLeadDiscoverySettings(settings);
      setSavedSettingsSnapshot(JSON.stringify(getSharedCampaignSettings(settings)));
      setHasSavedSettings(true);
      setSettingsLastSavedAt(updatedAt);
      showToast("Campaign settings saved.");
      await recordActivity(
        "Campaign settings updated",
        "Saved campaign and outreach preferences."
      );
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save campaign settings.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSaveCampaignPreset = async (name: string) => {
    const preset = await createCampaignPreset(name, settings);
    setCampaignPresets((previous) => [preset, ...previous]);
    await recordActivity("Campaign preset created", `Created "${preset.name}" as a personal campaign preset.`);
    return preset;
  };
  const handleRenameCampaignPreset = async (id: string, name: string) => {
    const previousPreset = campaignPresets.find((item) => item.id === id);
    const preset = await renameCampaignPreset(id, name);
    setCampaignPresets((previous) => previous.map((item) => item.id === preset.id ? preset : item));
    await recordActivity(
      "Campaign preset renamed",
      previousPreset
        ? `Renamed "${previousPreset.name}" to "${preset.name}".`
        : `Renamed a personal campaign preset to "${preset.name}".`
    );
    return preset;
  };
  const handleDeleteCampaignPreset = async (id: string) => {
    const preset = campaignPresets.find((item) => item.id === id);
    await deleteCampaignPreset(id);
    setCampaignPresets((previous) => previous.filter((item) => item.id !== id));
    await recordActivity(
      "Campaign preset deleted",
      preset ? `Deleted personal campaign preset "${preset.name}".` : "Deleted a personal campaign preset."
    );
  };
  const handleLoadCampaignPreset = (preset: CampaignPreset) => {
    settingsTouched.current = true;
    const presetSettings = {
      ...INITIAL_AI_SETTINGS,
      ...preset.settings,
      companyName: preset.settings.companyName?.trim() || ownerCompanyProfile.companyName,
      companyDescription:
        preset.settings.companyDescription?.trim() || ownerCompanyProfile.companyDescription,
      companyWebsite: preset.settings.companyWebsite?.trim() || ownerCompanyProfile.companyWebsite,
      companyPortfolioWebsite:
        preset.settings.companyPortfolioWebsite?.trim() || ownerCompanyProfile.companyPortfolioWebsite,
      sendingTimes:
        typeof preset.settings.sendingTimes === "string" && preset.settings.sendingTimes.trim()
          ? preset.settings.sendingTimes
          : defaultSendingTimes,
      draftCount: Math.min(5, Math.max(1, preset.settings.draftCount)),
    };
    setSettings({
      ...presetSettings,
      campaignGoalOptions: normalizeCampaignOptions(
        presetSettings.campaignGoalOptions,
        INITIAL_AI_SETTINGS.campaignGoalOptions,
        presetSettings.goal
      ),
      writingToneOptions: normalizeCampaignOptions(
        presetSettings.writingToneOptions,
        INITIAL_AI_SETTINGS.writingToneOptions,
        presetSettings.tone
      ),
    });
    showToast(`Loaded "${preset.name}". Shared campaign controls and your personal company profile are saved separately.`);
  };

  const handleGenerateCampaignPreview = async (
    previewSettings: Pick<AISettings, "goal" | "tone" | "instructions" | "companyName" | "companyDescription" | "companyWebsite" | "companyPortfolioWebsite">
  ) => {
    const response = await fetch("/api/campaigns/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: previewSettings }),
    });
    const data = await response.json() as {
      error?: string;
      subject?: string;
      body?: string;
    };
    if (!response.ok) {
      throw new Error(data.error || "Could not generate the campaign preview.");
    }
    if (typeof data.subject !== "string" || typeof data.body !== "string") {
      throw new Error("The AI returned an incomplete campaign preview.");
    }
    return { subject: data.subject, body: data.body };
  };

  const handleGenerateCampaignInstructions = async (
    campaignSettings: Pick<AISettings, "goal" | "tone" | "instructions" | "companyName" | "companyDescription">,
    presetId: string
  ) => {
    const response = await fetch("/api/campaigns/instructions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...campaignSettings, presetId }),
    });
    const data = await response.json() as {
      error?: string;
      instructions?: string;
    };
    if (!response.ok) {
      throw new Error(data.error || "Could not generate AI instructions.");
    }
    if (typeof data.instructions !== "string" || !data.instructions.trim()) {
      throw new Error("Gemini returned incomplete AI instructions.");
    }
    return data.instructions;
  };

  const saveLeadDraftUpdate = async (
    id: string,
    updates: {
      status?: "Pending Check" | "Approved" | "Removed";
      subject?: string;
      body?: string;
      bodyHtml?: string;
    }
  ) => {
    const response = await fetch("/api/leads/pending", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    });
    const data = await response.json() as { error?: string; warning?: string };
    if (!response.ok) {
      throw new Error(data.error || "Could not save Lead Discovery draft changes.");
    }
    if (data.warning) showToast(data.warning);
  };

  const handleUpdateDraft = (id: string, updates: Partial<DraftItem>) => {
    const existingDraft = drafts.find((draft) => draft.id === id);
    const hasContentChanges = Boolean(
      existingDraft &&
      (
        (updates.subject !== undefined && updates.subject !== existingDraft.subject) ||
        (updates.body !== undefined && updates.body !== existingDraft.body) ||
        (updates.bodyHtml !== undefined && updates.bodyHtml !== existingDraft.bodyHtml)
      )
    );
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
    if (
      updates.subject !== undefined ||
      updates.body !== undefined ||
      updates.bodyHtml !== undefined
    ) {
      void saveLeadDraftUpdate(id, {
        subject: updates.subject,
        body: updates.body,
        bodyHtml: updates.bodyHtml ?? undefined,
      }).then(async () => {
        if (hasContentChanges && existingDraft) {
          await recordActivity(
            "Draft updated",
            `Updated "${existingDraft.company || existingDraft.name}" in Pending Check.`
          );
        }
      }).catch((saveError: Error) => showToast(saveError.message));
    }
  };

  const handleAutosaveDraft = async (
    id: string,
    updates: Pick<DraftItem, "subject" | "body" | "bodyHtml">,
  ) => {
    setDrafts((prev) => prev.map((draft) => (draft.id === id ? { ...draft, ...updates } : draft)));
    await saveLeadDraftUpdate(id, richTextAvailable
      ? { ...updates, bodyHtml: updates.bodyHtml ?? undefined }
      : { ...updates, bodyHtml: undefined });
  };

  const resolveDraftMergeFields = (draft: DraftItem): DraftItem => ({
    ...draft,
    subject: draft.subject.replaceAll("[Name]", draft.name).replaceAll("[Company]", draft.company).replaceAll("[Email]", draft.email),
    body: draft.body.replaceAll("[Name]", draft.name).replaceAll("[Company]", draft.company).replaceAll("[Email]", draft.email),
    bodyHtml: draft.bodyHtml?.replaceAll("[Name]", draft.name).replaceAll("[Company]", draft.company).replaceAll("[Email]", draft.email),
  });

  const handleApproveDraft = async (id: string, updates?: Partial<DraftItem>) => {
    const draft = drafts.find((d) => d.id === id);
    if (!draft) return;
    const target = resolveDraftMergeFields({ ...draft, ...updates });

    const newLog: QueueLogItem = {
      id: `q-${Date.now()}`,
      draftId: id,
      recipient: target.name,
      email: target.email,
      company: target.company,
      subject: target.subject,
      body: target.body,
      attachments: target.attachments,
      scheduledBatch: "1:00 PM Batch",
      status: "Approved / Queued",
    };

    let savedLog: QueueLogItem | undefined;
    try {
      [savedLog] = await createQueueLogs([newLog]);
      await saveLeadDraftUpdate(id, {
        status: "Approved",
        subject: target.subject,
        body: target.body,
        bodyHtml: target.bodyHtml ?? undefined,
      });
    } catch (saveError) {
      if (savedLog) {
        try {
          await deleteQueueLog(savedLog.id);
        } catch (rollbackError) {
          showToast(
            `Could not approve this draft, and its activity log could not be rolled back: ${
              rollbackError instanceof Error ? rollbackError.message : "unknown error"
            }`
          );
          return;
        }
      }
      showToast(saveError instanceof Error ? saveError.message : "Could not approve this draft.");
      return;
    }

    setDrafts((prev) => prev.filter((d) => d.id !== id));
    setQueueLogs((prev) => [savedLog, ...prev]);
    showToast(`Approved & queued email for ${target.name}.`);
  };

  const handleRejectDraft = async (id: string) => {
    const target = drafts.find((d) => d.id === id);
    if (!target) return;
    try {
      await saveLeadDraftUpdate(id, { status: "Removed" });
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not remove the draft.");
      return;
    }
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    showToast(`Removed draft for ${target.name}.`);
    await recordActivity(
      "Draft removed",
      `Removed "${target.company || target.name}" from Pending Check.`
    );
  };

  const handleApproveDrafts = async (ids: string[]) => {
    const idSet = new Set(ids);
    const targets = drafts
      .filter((d) => idSet.has(d.id))
      .map(resolveDraftMergeFields);
    if (targets.length === 0) return;

    const timestamp = Date.now();
    const newLogs: QueueLogItem[] = targets.map((target, idx) => ({
      id: `q-${timestamp}-${idx}`,
      draftId: target.id,
      recipient: target.name,
      email: target.email,
      company: target.company,
      subject: target.subject,
      body: target.body,
      attachments: target.attachments,
      scheduledBatch: "1:00 PM Batch",
      status: "Approved / Queued",
    }));

    let savedLogs: QueueLogItem[];
    try {
      savedLogs = await createQueueLogs(newLogs);
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save approved activity logs.");
      return;
    }

    const approvalResults = await Promise.allSettled(
      targets.map((target) =>
        saveLeadDraftUpdate(target.id, {
          status: "Approved",
          subject: target.subject,
          body: target.body,
          bodyHtml: target.bodyHtml ?? undefined,
        })
      )
    );
    const failedApproval = approvalResults.find(
      (result): result is PromiseRejectedResult => result.status === "rejected"
    );
    if (failedApproval) {
      const [draftRollbacks, logRollbacks] = await Promise.all([
        Promise.allSettled(
          targets.map((target) =>
            saveLeadDraftUpdate(target.id, {
              status: "Pending Check",
              subject: target.subject,
              body: target.body,
              bodyHtml: target.bodyHtml ?? undefined,
            })
          )
        ),
        Promise.allSettled(savedLogs.map((log) => deleteQueueLog(log.id))),
      ]);
      const rollbackErrors = [...draftRollbacks, ...logRollbacks]
        .filter((result) => result.status === "rejected")
        .map((result) =>
          result.status === "rejected"
            ? result.reason instanceof Error ? result.reason.message : "unknown rollback error"
            : ""
        );
      showToast(
        `Could not approve all selected drafts: ${
          failedApproval.reason instanceof Error
            ? failedApproval.reason.message
            : "unknown error"
        }${rollbackErrors.length ? ` Rollback issue: ${rollbackErrors.join("; ")}` : ""}`
      );
      return;
    }

    setDrafts((prev) => prev.filter((d) => !idSet.has(d.id)));
    setQueueLogs((prev) => [...savedLogs, ...prev]);
    showToast(
      `Approved & queued ${targets.length} draft${
        targets.length === 1 ? "" : "s"
      }.`
    );
  };

  const handleRejectDrafts = async (ids: string[]) => {
    const idSet = new Set(ids);
    const targets = drafts.filter((d) => idSet.has(d.id));
    if (targets.length === 0) return;

    const results = await Promise.allSettled(
      targets.map((target) => saveLeadDraftUpdate(target.id, { status: "Removed" }))
    );
    const removedTargets = targets.filter((_, index) => results[index].status === "fulfilled");
    const removedIds = new Set(removedTargets.map((target) => target.id));
    setDrafts((prev) => prev.filter((draft) => !removedIds.has(draft.id)));
    const failedCount = targets.length - removedTargets.length;
    const failedResult = results.find(
      (result): result is PromiseRejectedResult => result.status === "rejected"
    );
    const failureDetail = failedResult
      ? failedResult.reason instanceof Error
        ? ` ${failedResult.reason.message}`
        : " Review the failed draft and try again."
      : "";
    showToast(
      failedCount > 0
        ? `Removed ${removedTargets.length}; could not remove ${failedCount} draft${failedCount === 1 ? "" : "s"}.${failureDetail}`
        : `Removed ${removedTargets.length} draft${removedTargets.length === 1 ? "" : "s"}.`
    );
    if (removedTargets.length > 0) {
      await recordActivity(
        "Drafts removed",
        `Removed ${removedTargets.length} draft${removedTargets.length === 1 ? "" : "s"} from Pending Check.`
      );
    }
  };

  const handleSaveToLibrary = async (draft: DraftItem) => {
    try {
      const companyTitle = draft.company.trim().slice(0, 80).trim();
      const fallbackTitle = draft.name.trim().slice(0, 80).trim();
      const { email: savedEmail, created } = await saveSavedEmailOnce(
        {
          title: companyTitle || fallbackTitle || "Saved Draft",
          tag: draft.category ?? "Website & System Offer",
          leadSource: draft.context.startsWith("Lead Discovery:")
            ? "exa_search"
            : "manual",
          subject: draft.subject,
          body: draft.body,
          bodyHtml: draft.bodyHtml ?? undefined,
        },
        { type: "draft", id: draft.id }
      );
      setSavedEmails((prev) => [
        savedEmail,
        ...prev.filter((item) => item.id !== savedEmail.id),
      ]);
      showToast("Saved to library!");
      if (created) {
        await recordActivity(
          "Saved draft to library",
          `Saved "${savedEmail.title}" to Saved Drafts from Pending Check.`
        );
      }
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save draft to the library.");
      throw saveError;
    }
  };

  const handleSaveQueuedToLibrary = async (item: SavedEmailItem) => {
    try {
      const { email: savedEmail, created } = await saveSavedEmailOnce(item, {
        type: "queue",
        id: item.id,
      });
      setSavedEmails((prev) => [
        savedEmail,
        ...prev.filter((saved) => saved.id !== savedEmail.id),
      ]);
      showToast("Saved to library!");
      if (created) {
        await recordActivity(
          "Saved draft to library",
          `Saved "${savedEmail.title}" to Saved Drafts from Send Queue.`
        );
      }
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save draft to the library.");
      throw saveError;
    }
  };

  const handleDeleteSavedEmail = async (id: string) => {
    const deletedEmail = savedEmails.find((item) => item.id === id);
    await deleteSavedEmail(id);
    setSavedEmails((prev) => prev.filter((item) => item.id !== id));
    showToast("Removed from Saved Drafts.");
    await recordActivity(
      "Saved draft removed",
      deletedEmail
        ? `Removed "${deletedEmail.title}" from Saved Drafts.`
        : "Removed a draft from Saved Drafts."
    );
  };

  const handleAddSavedEmail = async (
    item: Omit<SavedEmailItem, "id" | "createdAt">
  ) => {
    const newSaved = await createSavedEmail(item);
    setSavedEmails((prev) => [newSaved, ...prev]);
    showToast(`Added "${item.title}" to Saved Drafts.`);
    await recordActivity(
      "Saved draft to library",
      `Saved "${newSaved.title}" to Saved Drafts.`
    );
  };

  const handleUpdateSavedEmail = async (
    id: string,
    updates: Omit<SavedEmailItem, "id" | "createdAt">
  ) => {
    const updatedEmail = await updateSavedEmail(id, updates);
    setSavedEmails((prev) =>
      prev.map((item) => (item.id === id ? updatedEmail : item))
    );
    showToast("All changes saved to Saved Drafts.");
    await recordActivity(
      "Saved draft updated",
      `Updated "${updatedEmail.title}" in Saved Drafts.`
    );
  };

  const handleSaveToPendingCheck = async (
    draft: Omit<DraftItem, "id">,
    attachmentFiles: File[] = [],
    campaignPresetId?: string
  ) => {
    let createdDraftId: string | null = null;
    const uploadedStoragePaths: string[] = [];
    let unconfirmedStoragePath: string | null = null;
    const savedAttachments: DraftAttachment[] = [];
    try {
      let totalAttachmentSize = 0;
      for (const file of attachmentFiles) {
        if (!isAllowedAttachment(file.name, file.type)) {
          throw new Error("Attach a PDF, JPG, or PNG file.");
        }
        if (file.size < 1 || file.size > MAX_ATTACHMENT_FILE_SIZE) {
          throw new Error("Each attachment must be 5 MB or smaller.");
        }
        totalAttachmentSize += file.size;
        if (totalAttachmentSize > MAX_DRAFT_ATTACHMENT_SIZE) {
          throw new Error("Attachments for this draft cannot exceed 10 MB total.");
        }
      }

      const response = await fetch("/api/leads/pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          ...(campaignPresetId ? { campaignPresetId } : {}),
        }),
      });
      const data = await response.json() as {
        error?: string;
        draft?: DraftItem;
        attachmentsAvailable?: boolean;
        richTextAvailable?: boolean;
      };
      if (!response.ok) {
        throw new Error(data.error || "Could not save the draft to Pending Check.");
      }
      if (!data.draft) {
        throw new Error("The saved draft was missing from the server response.");
      }
      const savedDraft = data.draft;
      createdDraftId = savedDraft.id;
      if (data.attachmentsAvailable === false) setAttachmentsAvailable(false);
      if (data.richTextAvailable === false) setRichTextAvailable(false);
      if (attachmentFiles.length > 0 && data.attachmentsAvailable === false) {
        throw new Error(
          "Private attachment storage is unavailable. Run supabase/draft-attachments.sql in Supabase, then try again."
        );
      }

      if (attachmentFiles.length > 0) {
        const supabase = createBrowserSupabaseClient();
        for (const file of attachmentFiles) {
          const storagePath = `${savedDraft.id}/${crypto.randomUUID()}`;
          const { error: uploadError } = await supabase.storage
            .from(DRAFT_ATTACHMENT_BUCKET)
            .upload(storagePath, file, {
              cacheControl: "3600",
              contentType: file.type,
              upsert: false,
            });
          if (uploadError) {
            if (/row-level security policy/i.test(uploadError.message)) {
              throw new Error(
                "Supabase blocked this upload. Run supabase/draft-attachments.sql to apply the private storage policies."
              );
            }
            throw new Error(`Could not upload the attachment: ${uploadError.message}`);
          }
          uploadedStoragePaths.push(storagePath);
          unconfirmedStoragePath = storagePath;

          let attachmentResponse: Response;
          try {
            attachmentResponse = await fetch("/api/leads/pending/attachments", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                draftId: savedDraft.id,
                fileName: file.name,
                contentType: file.type,
                fileSize: file.size,
                storagePath,
              }),
            });
          } catch {
            throw new Error(
              "Could not confirm an uploaded attachment. The incomplete draft will be cleaned up."
            );
          }
          const attachmentData = await attachmentResponse.json() as {
            error?: string;
            attachment?: DraftAttachment;
          };
          if (!attachmentResponse.ok || !attachmentData.attachment) {
            throw new Error(attachmentData.error || "Could not save an attachment.");
          }
          savedAttachments.push(attachmentData.attachment);
          unconfirmedStoragePath = null;
        }
      }

      const completedDraft = {
        ...savedDraft,
        attachments: [...(savedDraft.attachments ?? []), ...savedAttachments],
      };
      setDrafts((previous) => [
        completedDraft,
        ...previous.filter((item) => item.id !== completedDraft.id),
      ]);
      setActiveTab("pending");
      const title = draft.company.trim() || draft.name.trim() || "Draft";
      const source = draft.context.startsWith("Lead Discovery:")
        ? " from Lead Discovery"
        : "";
      showToast("All changes saved to Pending Check.");
      await recordActivity(
        "Draft created",
        `Created "${title}" in Pending Check${source}.`
      );
      return true;
    } catch (saveError) {
      const errorMessage =
        saveError instanceof Error
          ? saveError.message
          : "Could not save the draft to Pending Check.";
      let cleanupMessage = "";
      if (createdDraftId) {
        let draftRemovalSucceeded = false;
        try {
          const removalResponse = await fetch("/api/leads/pending", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: createdDraftId, status: "Removed" }),
          });
          const removalData = await removalResponse.json() as { error?: string };
          if (!removalResponse.ok) {
            cleanupMessage = ` The incomplete draft could not be marked as removed: ${removalData.error || "unknown cleanup error"}.`;
          } else {
            draftRemovalSucceeded = true;
          }
        } catch {
          cleanupMessage = " The incomplete draft could not be marked as removed.";
        }

        const storagePathsToClean = draftRemovalSucceeded
          ? unconfirmedStoragePath
            ? [unconfirmedStoragePath]
            : []
          : uploadedStoragePaths;
        if (storagePathsToClean.length > 0) {
          try {
            const supabase = createBrowserSupabaseClient();
            const { error: storageCleanupError } = await supabase.storage
              .from(DRAFT_ATTACHMENT_BUCKET)
              .remove(storagePathsToClean);
            if (storageCleanupError) {
              cleanupMessage += " Some uploaded files may need manual cleanup.";
            }
          } catch {
            cleanupMessage += " Some uploaded files may need manual cleanup.";
          }
        }
      }
      showToast(`${errorMessage}${cleanupMessage}`);
      return false;
    }
  };

  const handleSendManually = async (payload: {
    recipient: string;
    email: string;
    company: string;
    subject: string;
    body: string;
  }) => {
    const newLog: QueueLogItem = {
      id: `q-manual-${Date.now()}`,
      recipient: payload.recipient,
      email: payload.email,
      company: payload.company,
      subject: payload.subject,
      body: payload.body,
      scheduledBatch: "Manual Send",
      status: "Sent",
    };

    try {
      const [savedLog] = await createQueueLogs([newLog]);
      setQueueLogs((prev) => [savedLog, ...prev]);
    } catch (saveError) {
      showToast(
        saveError instanceof Error
          ? `Email was marked sent, but its activity log could not be saved: ${saveError.message}`
          : "Email was marked sent, but its activity log could not be saved."
      );
      return;
    }

    setSentTodayCount((count) => count + 1);
    showToast("Email sent manually!");
  };

  const handleSendQueued = async (
    id: string,
  ): Promise<{ blocked: boolean; message?: string }> => {
    const target = queueLogs.find((item) => item.id === id);
    if (!target || target.status !== "Approved / Queued") {
      return { blocked: true, message: "This draft is no longer in the send queue." };
    }

    const response = await fetch("/api/queue/safety-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: target.email }),
    });
    const data = await response.json() as { error?: string; blocked?: boolean; reason?: string | null };
    if (!response.ok) {
      throw new Error(data.error || "Could not verify the recipient before sending.");
    }
    if (typeof data.blocked !== "boolean") {
      throw new Error("The recipient safety check returned an invalid response.");
    }
    if (data.blocked) {
      const reason = data.reason ? ` (${data.reason})` : "";
      return {
        blocked: true,
        message: `This recipient is on the blocked-contact list and cannot be sent email${reason}.`,
      };
    }

    const updatedLog = await updateQueueLogStatus(id, "Sent");
    setQueueLogs((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: updatedLog.status, timestamp: updatedLog.timestamp }
          : item
      )
    );
    setSentTodayCount((count) => count + 1);
    showToast(`${target.recipient} was marked as sent in the queue.`);
    return { blocked: false };
  };

  const handleMoveQueuedBack = async (item: QueueLogItem) => {
    try {
      if (item.draftId) {
        await saveLeadDraftUpdate(item.draftId, {
          status: "Pending Check",
          subject: item.subject,
          body: item.body ?? "",
        });
      }
      await deleteQueueLog(item.id);
    } catch (moveError) {
      showToast(
        moveError instanceof Error
          ? `Could not move this draft back: ${moveError.message}`
          : "Could not move this draft back."
      );
      return;
    }

    setQueueLogs((prev) => prev.filter((entry) => entry.id !== item.id));
    const draftId = item.draftId ?? `d-recheck-${Date.now()}`;
    setDrafts((prev) => [
      {
        id: draftId,
        name: item.recipient,
        email: item.email,
        company: item.company,
        context: "Re-checked approved email",
        subject: item.subject,
        body: item.body ?? "",
        attachments: item.attachments,
      },
      ...prev,
    ]);
    setActiveTab("pending");
    showToast(`${item.recipient} moved back to Pending Check.`);
    await recordActivity(
      "Draft returned to Pending Check",
      `Moved "${item.company || item.recipient}" from Send Queue back to Pending Check.`
    );
  };

  const handleSaveQueuedChanges = async (id: string, subject: string, body: string) => {
    let updatedLog: QueueLogItem;
    try {
      updatedLog = await updateQueueLogContent(id, subject, body);
    } catch (saveError) {
      showToast(
        saveError instanceof Error
          ? `Could not save queued draft changes: ${saveError.message}`
          : "Could not save queued draft changes."
      );
      throw saveError;
    }

    setQueueLogs((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, subject: updatedLog.subject, body: updatedLog.body }
          : item
      )
    );
    showToast("Queued draft changes saved.");
    await recordActivity(
      "Queued draft updated",
      `Updated the queued email for "${updatedLog.company || updatedLog.recipient}".`
    );
  };

  const queuedCount = queueLogs.filter(
    (item) => item.status === "Approved / Queued"
  ).length;

  return (
    <DashboardShell
      activeTab={activeTab}
      onTabChange={(tab) => {
        if (tab === "library") setLibrarySection("emails");
        setActiveTab(tab);
      }}
      pendingCount={drafts.length}
      queuedCount={queuedCount}
      profileName={profile.name}
      profilePhoto={profile.photo}
      onSignOut={onSignOut}
      roleLabel={profile.name ? `${profile.name} • FSudoLab` : roleLabel}
    >
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Summary Stats Bar (shown on Queue & Reports tabs only) */}
      {activeTab !== "dashboard" &&
        activeTab !== "setup" &&
        activeTab !== "leads" &&
        activeTab !== "pending" &&
        activeTab !== "library" &&
        activeTab !== "queue" &&
        activeTab !== "logs" &&
        activeTab !== "reports" &&
        activeTab !== "profile" &&
        activeTab !== "settings" && (
        <FadeIn delay={0}>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-[#6D28D9] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  Pending Check
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#6D28D9]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#14092A]">
                {drafts.length}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569]">
                Waiting for review
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-[#9333EA] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  Approved &amp; Queued
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 text-[#9333EA]">
                  <MailCheck className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#14092A]">
                {queuedCount}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569]">
                Ready for next batch
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-emerald-500 bg-white p-3.5 shadow-sm sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  Sent Today
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <Send className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#14092A]">
                {sentTodayCount} / 30
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569]">
                Across 3 daily batches
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-slate-400 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  Cleaned / Unsubscribed
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <Filter className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#14092A]">
                5 filtered out
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569]">
                Duplicates &amp; opt-outs
              </p>
            </div>
          </div>
        </FadeIn>
      )}

      {/* Active Tab Content */}
      <FadeIn delay={100}>
        {activeTab === "dashboard" && (
          <DashboardOverviewTab
            pendingCount={drafts.length}
            queuedCount={queuedCount}
            sentTodayCount={sentTodayCount}
            drafts={drafts}
            savedEmails={savedEmails}
            accountActivity={accountActivity}
            onTabChange={(tab) => {
              if (tab === "library") setLibrarySection("emails");
              setActiveTab(tab);
            }}
            onApproveDraft={handleApproveDraft}
            onUpdateDraft={handleUpdateDraft}
            onAutosaveDraft={handleAutosaveDraft}
            onRejectDraft={handleRejectDraft}
            onSaveToLibrary={handleSaveToLibrary}
          />
        )}

        {activeTab === "setup" && (
          <CampaignSetupTab
            activeListName={activeContactListName}
            activeContactCount={contacts.length}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onSaveSettings={handleSaveSettings}
            settingsAreDirty={settingsAreDirty}
            settingsLoaded={settingsLoaded}
            settingsSaving={settingsSaving}
            hasSavedSettings={hasSavedSettings}
            settingsLastSavedAt={settingsLastSavedAt}
            campaignPresets={campaignPresets}
            campaignPresetsLoading={campaignPresetsLoading}
            selectedPresetId={selectedCampaignPresetId}
            onSelectedPresetChange={setSelectedCampaignPresetId}
            onToast={showToast}
            onSavePreset={handleSaveCampaignPreset}
            onRenamePreset={handleRenameCampaignPreset}
            onDeletePreset={handleDeleteCampaignPreset}
            onLoadPreset={handleLoadCampaignPreset}
            onGeneratePreview={handleGenerateCampaignPreview}
            onGenerateInstructions={handleGenerateCampaignInstructions}
            companyProfiles={companyProfiles}
            companyProfilesAvailable={companyProfilesAvailable}
            onCompanyProfilesChange={setCompanyProfiles}
            onOpenSavedLibrary={() => {
              setLibrarySection("emails");
              setActiveTab("library");
            }}
          />
        )}

        {activeTab === "leads" && (
          <LeadDiscoveryTab
            campaignSettings={settings}
            campaignPresetId={selectedCampaignPresetId}
            onCreateDraft={handleSaveToPendingCheck}
            onOpenCampaignSettings={() => setActiveTab("setup")}
            onRecordActivity={recordActivity}
          />
        )}

        {activeTab === "pending" && (
          <PendingCheckTab
            drafts={drafts}
            attachmentsAvailable={attachmentsAvailable}
            richTextAvailable={richTextAvailable}
            savedEmails={savedEmails}
            onUpdateDraft={handleUpdateDraft}
            onAutosaveDraft={handleAutosaveDraft}
            onApproveDraft={handleApproveDraft}
            onRejectDraft={handleRejectDraft}
            onApproveDrafts={handleApproveDrafts}
            onRejectDrafts={handleRejectDrafts}
            onSaveToLibrary={handleSaveToLibrary}
          />
        )}

        {activeTab === "library" && (
          <div className="space-y-5">
            <div
              role="group"
              aria-label="Saved Library sections"
              className="inline-flex rounded-xl border border-purple-100 bg-white p-1 shadow-sm"
            >
              <button
                type="button"
                aria-pressed={librarySection === "emails"}
                onClick={() => setLibrarySection("emails")}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                  librarySection === "emails"
                    ? "bg-purple-100 text-[#6D28D9]"
                    : "text-[#64748B] hover:bg-purple-50"
                }`}
              >
                Saved Drafts
              </button>
              <button
                type="button"
                aria-pressed={librarySection === "contacts"}
                onClick={() => setLibrarySection("contacts")}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                  librarySection === "contacts"
                    ? "bg-purple-100 text-[#6D28D9]"
                    : "text-[#64748B] hover:bg-purple-50"
                }`}
              >
                Contact Lists
              </button>
            </div>
            {librarySection === "emails" ? (
              <SavedLibraryTab
                savedEmails={savedEmails}
                savedEmailsLoading={savedEmailsLoading}
                categories={emailCategories}
                contacts={contacts}
                attachmentsAvailable={attachmentsAvailable}
                onSaveToPendingCheck={handleSaveToPendingCheck}
                onSendManually={handleSendManually}
                onAddSavedEmail={handleAddSavedEmail}
                onUpdateSavedEmail={handleUpdateSavedEmail}
                onDeleteSavedEmail={handleDeleteSavedEmail}
              />
            ) : (
              <SavedContactListsTab
                savedContactLists={savedContactLists}
                activeListName={activeContactListName}
                currentContacts={contacts}
                currentFilteredContacts={filteredContacts}
                onLoadSampleContacts={handleLoadSampleContacts}
                onImportContacts={handleImportContactList}
                onSaveContactList={handleSaveContactList}
                onLoadSavedList={(list) => {
                  handleLoadSavedContactList(list);
                  setActiveTab("setup");
                }}
                onRenameSavedList={handleRenameSavedContactList}
                onDeleteSavedList={handleDeleteSavedContactList}
                onAddContact={handleAddSavedListContact}
                onUpdateContact={handleUpdateSavedListContact}
                onRemoveContact={handleRemoveSavedListContact}
                onRestoreFilteredContact={handleRestoreSavedListFilteredContact}
                onDeleteFilteredContact={handleDeleteSavedListFilteredContact}
              />
            )}
          </div>
        )}

        {activeTab === "logs" && (
          <QueueLogsTab logs={queueLogs} accountActivity={accountActivity} />
        )}

        {activeTab === "queue" && (
          <QueueTab
            logs={queueLogs}
            savedEmails={savedEmails}
            onSend={handleSendQueued}
            onMoveBack={handleMoveQueuedBack}
            onSaveChanges={handleSaveQueuedChanges}
            onSaveToLibrary={handleSaveQueuedToLibrary}
          />
        )}

        {activeTab === "settings" && (
          <SettingsTab
            settings={settings}
            onUpdate={handleUpdateSettings}
            onSave={handleSaveSettings}
            categories={emailCategories}
            savedEmails={savedEmails}
            onUpdateCategories={setEmailCategories}
          />
        )}

        {activeTab === "profile" && (
          <ProfileTab
            profile={profile}
            onSave={handleSaveEmployeeProfile}
            onSavePhoto={handleSaveEmployeePhoto}
            onChangePassword={changeSignedInPassword}
            onToast={showToast}
            onActivity={recordActivity}
          />
        )}

        {activeTab === "reports" && (
          <ReportsTab
            onExportSummary={() => showToast("Summary report exported!")}
          />
        )}
      </FadeIn>
    </DashboardShell>
  );
}

// ─── System Admin Workspace ───────────────────────────────────────────────────

function AdminDashboardContent({
  roleLabel,
  onSignOut,
  initialProfile,
}: {
  roleLabel: string;
  onSignOut: () => void;
  initialProfile: AdminProfileData;
}) {

  const [activeTab, setActiveTab] = useDashboardTab<AdminTab>("dashboard", [
    "dashboard",
    "users",
    "api",
    "unsubscribed",
    "auditLog",
    "settings",
    "profile",
  ]);
  const [users, setUsers] = useState<AdminUserAccount[]>([]);
  const [blockedList, setBlockedList] = useState<AdminBlockedContact[]>([]);
  const [blockedListLoading, setBlockedListLoading] = useState(true);
  const [blockedListError, setBlockedListError] = useState<string | null>(null);
  const [adminAuditEvents, setAdminAuditEvents] = useState<AdminAuditEvent[]>(
    []
  );
  const [adminAuditLoading, setAdminAuditLoading] = useState(true);
  const [adminAuditError, setAdminAuditError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [openAdminInvite, setOpenAdminInvite] = useState(false);
  const [adminProfile, setAdminProfile] =
    useState<AdminProfileData>(initialProfile);

  useEffect(() => {
    let active = true;
    fetchTeamMembers()
      .then((members) => {
        if (active) setUsers(members);
      })
      .catch(() => {
        if (active) setUsers([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminAuditEvents()
      .then((events) => {
        if (active) {
          setAdminAuditEvents(events);
          setAdminAuditError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setAdminAuditError(
            error instanceof Error
              ? error.message
              : "Could not load admin activity."
          );
        }
      })
      .finally(() => {
        if (active) setAdminAuditLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/blocked-contacts")
      .then(async (response) => {
        const data = await response.json() as { error?: string; contacts?: AdminBlockedContact[] };
        if (!response.ok) throw new Error(data.error || "Could not load blocked contacts.");
        if (!Array.isArray(data.contacts)) throw new Error("The blocked-contact list response was invalid.");
        if (active) { setBlockedList(data.contacts); setBlockedListError(null); }
      })
      .catch((error: unknown) => { if (active) setBlockedListError(error instanceof Error ? error.message : "Could not load blocked contacts."); })
      .finally(() => { if (active) setBlockedListLoading(false); });
    return () => { active = false; };
  }, []);


  const handleAdminTabChange = (tab: AdminTab) => {
    if (tab !== "dashboard") setOpenAdminInvite(false);
    setActiveTab(tab);
  };

  const handleOpenAdminInvite = () => {
    setOpenAdminInvite(true);
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  const handleSaveUser = (
    payload: Omit<AdminUserAccount, "id">,
    editId?: string
  ) => {
    if (editId) {
      setUsers((prev) =>
        prev.map((u) => (u.id === editId ? { ...payload, id: editId } : u))
      );
      showToast(`Updated account for ${payload.name}.`);
      void recordAdminAuditEvent({
        action: "Updated team member",
        area: "Users & permissions",
        activityType: "Team & access",
        target: payload.email,
        details: `Updated the team account for ${payload.name}.`,
        newValue: `${payload.role} · ${payload.status}`,
      }).then((event) =>
        setAdminAuditEvents((current) => [event, ...current])
      ).catch(() => undefined);
    } else {
      setUsers((prev) => [{ ...payload, id: `au-${Date.now()}` }, ...prev]);
      void fetchTeamMembers().then(setUsers).catch(() => undefined);
      showToast(`Invite sent to ${payload.email}. They'll choose their own password.`);
      void recordAdminAuditEvent({
        action: "Sent team invite",
        area: "Users & permissions",
        activityType: "Team & access",
        target: payload.email,
        details: `Invited ${payload.name} to join the workspace.`,
        newValue: `${payload.role} · Invite Sent`,
      }).then((event) =>
        setAdminAuditEvents((current) => [event, ...current])
      ).catch(() => undefined);
    }
  };

  const handleToggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, status: u.status === "Active" ? "Disabled" : "Active" }
          : u
      )
    );
    showToast("Team member status updated.");
    const target = users.find((user) => user.id === id);
    if (target) {
      const nextStatus =
        target.status === "Active" ? "Disabled" : "Active";
      void recordAdminAuditEvent({
        action: "Updated account status",
        area: "Users & permissions",
        activityType: "Team & access",
        target: target.email,
        details: `Changed the account status for ${target.name}.`,
        previousValue: target.status,
        newValue: nextStatus,
      }).then((event) =>
        setAdminAuditEvents((current) => [event, ...current])
      ).catch(() => undefined);
    }
  };

  const handleRemoveUser = (id: string) => {
    const target = users.find((u) => u.id === id);
    if (target?.role === "System Admin") return;
    void removeTeamMember(id)
      .then(() => {
        setUsers((prev) => prev.filter((u) => u.id !== id));
        if (target) {
          showToast(`${target.name} was removed from the team.`);
          void recordAdminAuditEvent({
            action: "Removed team member",
            area: "Users & permissions",
            activityType: "Team & access",
            target: target.email,
            details: `Removed ${target.name} from the workspace.`,
            previousValue: target.role,
          }).then((event) =>
            setAdminAuditEvents((current) => [event, ...current])
          ).catch(() => undefined);
        }
      })
      .catch((error: unknown) => {
        showToast(
          error instanceof Error
            ? error.message
            : "Could not remove this team member."
        );
      });
  };

  const handleResendInvite = async (user: AdminUserAccount) => {
    const names = user.name.split(" ");
    await sendTeamInvite(
      {
        firstName: names.slice(0, -1).join(" ") || names[0] || "",
        lastName: names.length > 1 ? names.at(-1) ?? "" : "",
        email: user.email,
        role: user.role,
      },
      { resend: true }
    );
    showToast(`Invite resent to ${user.email}.`);
    const event = await recordAdminAuditEvent({
      action: "Resent team invite",
      area: "Users & permissions",
      activityType: "Team & access",
      target: user.email,
      details: `Resent the workspace invite to ${user.name}.`,
      newValue: "Invite Sent",
    });
    setAdminAuditEvents((current) => [event, ...current]);
  };

  const handleCancelInvite = async (user: AdminUserAccount) => {
    await removeTeamMember(user.id);
    setUsers((current) => current.filter((item) => item.id !== user.id));
    showToast(`Invite canceled for ${user.email}.`);
    const event = await recordAdminAuditEvent({
      action: "Canceled team invite",
      area: "Users & permissions",
      activityType: "Team & access",
      target: user.email,
      details: `Canceled the pending invite for ${user.name}.`,
      previousValue: "Invite Sent",
    });
    setAdminAuditEvents((current) => [event, ...current]);
  };

  const handleAddBlocked = (email: string, company: string, reasonDetail: string) => {
    void fetch("/api/blocked-contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, company, reasonDetail }),
    })
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          contact?: AdminBlockedContact;
        };
        if (!response.ok) throw new Error(data.error || "Could not add this blocked contact.");
        if (!data.contact) throw new Error("The saved blocked contact was not returned.");
        setBlockedList((prev) => [data.contact!, ...prev]);
        showToast(`${email} added to Unsubscribed List.`);
        void recordAdminAuditEvent({
          action: "Added blocked contact",
          area: "Suppression list",
          activityType: "Protection",
          target: email,
          details: `Added ${company || email} to the blocked contact list.`,
          newValue: "Blocked",
        }).then((event) =>
          setAdminAuditEvents((current) => [event, ...current])
        ).catch(() => undefined);
      })
      .catch((error: unknown) => {
        showToast(error instanceof Error ? error.message : "Could not add this blocked contact.");
      });
  };

  const activeUsers = users.filter((u) => u.status === "Active");
  const employeeCount = activeUsers.filter((u) => u.role === "Employee").length;
  const ownerCount = activeUsers.filter((u) => u.role === "Owner").length;
  const adminCount = activeUsers.filter((u) => u.role === "System Admin").length;

  const adminTabTitle: Record<AdminTab, string> = {
    dashboard: "Dashboard",
    users: "Users & Permissions",
    api: "API Connections",
    unsubscribed: "Unsubscribes & Bounces",
    auditLog: "Audit Log",
    settings: "Settings",
    profile: "My Profile",
  };

  return (
    <AdminDashboardShell
      activeTab={activeTab}
      onTabChange={handleAdminTabChange}
      roleLabel={roleLabel}
      headerTitle={adminTabTitle[activeTab]}
      profileName={adminProfile.name}
      profilePhoto={adminProfile.photo}
      onSignOut={onSignOut}
    >
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-20 z-[80] flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg lg:bottom-4"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {openAdminInvite && (
        <AdminUserInviteDialog
          onClose={() => setOpenAdminInvite(false)}
          onSave={handleSaveUser}
        />
      )}

      {/* Admin dashboard overview */}
      {activeTab === "dashboard" && <FadeIn delay={0}>
        <div className="mb-6 space-y-5">
        <section className="relative overflow-hidden rounded-[1.8rem] border border-[#38205F] bg-[#1B1030] p-5 text-white shadow-[0_18px_50px_rgba(27,16,48,0.22)] sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-purple-500/25 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[-5rem] left-1/3 h-40 w-40 rounded-full bg-fuchsia-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-purple-300">System Admin workspace</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome back, {adminProfile.firstName}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-purple-200/85">
                Manage team access, invitations, API connections, and workspace protection from one place.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAdminInvite}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#6D28D9] shadow-lg shadow-purple-950/20 transition hover:-translate-y-0.5 hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <UserPlus className="h-4 w-4" />
              Invite Member
            </button>
          </div>
        </section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <button type="button" onClick={() => setActiveTab("users")} className="w-full cursor-pointer rounded-[1.4rem] border border-[#38205F] bg-[#1B1030] p-4 text-left text-white shadow-[0_12px_34px_rgba(20,9,42,0.14)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(27,16,48,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-200">
                Active Team Accounts
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/20 text-purple-200">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              {activeUsers.length} users
            </p>
            <p className="mt-0.5 text-[11px] text-purple-200/80">
              {employeeCount} Employees • {ownerCount} Owner • {adminCount} Admin
            </p>
          </button>
          <button type="button" onClick={() => setActiveTab("api")} className="w-full cursor-pointer rounded-[1.4rem] border border-purple-100/80 bg-white p-4 text-left shadow-[0_12px_34px_rgba(20,9,42,0.07)] transition hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Connected Services
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <KeyRound className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-xl font-bold text-[#14092A] sm:text-2xl">
              Needs Setup
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              AI Writer &amp; Email Sender credentials
            </p>
          </button>
          <button type="button" onClick={() => setActiveTab("unsubscribed")} className="w-full cursor-pointer rounded-[1.4rem] border border-purple-100/80 bg-white p-4 text-left shadow-[0_12px_34px_rgba(20,9,42,0.07)] transition hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Blocked Unsubscribes
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Ban className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-xl font-bold text-[#14092A] sm:text-2xl">
              {blockedList.length} contacts
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              Protected from all campaigns
            </p>
          </button>
        </div>
        </div>
      </FadeIn>}

      {/* Active Admin Tab Content */}
      <FadeIn delay={100}>
        {activeTab === "dashboard" && (
          <section className="space-y-5">
            <AdminOverviewCards
              users={users}
              blockedContacts={blockedList}
              auditEvents={adminAuditEvents}
              auditLoading={adminAuditLoading}
              auditError={adminAuditError}
              onNavigate={handleAdminTabChange}
              onOpenInvite={handleOpenAdminInvite}
              onResendInvite={handleResendInvite}
              onCancelInvite={handleCancelInvite}
            />

          </section>
        )}
        {activeTab === "users" && (
          <AdminUsersTab
            users={users}
            onSaveUser={handleSaveUser}
            onToggleUserStatus={handleToggleUserStatus}
            onRemoveUser={handleRemoveUser}
          />
        )}
        {activeTab === "api" && <AdminApiDomainTab onNotify={showToast} />}
        {activeTab === "unsubscribed" && (
          <AdminUnsubscribedTab
            contacts={blockedList}
            isLoading={blockedListLoading}
            loadError={blockedListError}
            onAddBlocked={handleAddBlocked}
          />
        )}
        {activeTab === "auditLog" && (
          <AdminAuditLogTab
            events={adminAuditEvents}
            isLoading={adminAuditLoading}
            loadError={adminAuditError}
          />
        )}
        {activeTab === "settings" && <AdminSettingsTab />}
        {activeTab === "profile" && (
          <AdminProfileTab
            profile={adminProfile}
            onSave={setAdminProfile}
            onChangePassword={changeSignedInPassword}
          />
        )}
      </FadeIn>
    </AdminDashboardShell>
  );
}

// ─── Router ───────────────────────────────────────────────────────────────────

function DashboardContent() {
  const router = useRouter();
  const [session, setSession] = useState<SignedInProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createBrowserSupabaseClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_OUT" || !active) return;
      setSession(null);
      setCheckingSession(false);
      router.replace("/login");
    });

    loadSignedInProfile()
      .then((profile) => {
        if (!active) return;
        if (!profile) {
          router.replace("/login");
          return;
        }
        setSession(profile);
        setCheckingSession(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleSignOut = async () => {
    try {
      await recordAccountActivity("Signed out", "Signed out of the AImail workspace.");
    } catch (error) {
      console.error("Could not record sign-out activity.", error);
    }
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  if (checkingSession || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8FF] text-sm font-medium text-[#475569]">
        Loading AImail Dashboard...
      </div>
    );
  }

  if (session.role === "owner") {
    return <OwnerDashboardContent roleLabel={session.label} onSignOut={handleSignOut} initialProfile={session} />;
  }
  if (session.role === "admin") {
    return (
      <AdminDashboardContent
        roleLabel={session.label}
        onSignOut={handleSignOut}
        initialProfile={{
          id: session.employeeId || "ADM-0001",
          firstName: session.firstName,
          lastName: session.lastName,
          name: session.fullName,
          email: session.email,
          phone: session.phone,
          department: session.department,
          photo: session.photo,
        }}
      />
    );
  }
  return (
    <EmployeeDashboardContent
      roleLabel={session.label}
      onSignOut={handleSignOut}
      initialProfile={{ employeeId: session.employeeId, firstName: session.firstName, lastName: session.lastName, name: session.fullName, photo: session.photo, photoPath: session.photoPath, photoError: session.photoError, photoFile: null, photoRemoved: false, email: session.email, phone: session.phone, department: session.department }}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8FF] text-sm font-medium text-[#475569]">
          Loading AImail Dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
