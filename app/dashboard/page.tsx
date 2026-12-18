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
import type { AccountActivity } from "@/components/dashboard/SettingsTab";
import { ReportsTab } from "@/components/dashboard/ReportsTab";
import { OwnerOverviewTab } from "@/components/dashboard/owner/OwnerOverviewTab";
import { OwnerCampaignsTab } from "@/components/dashboard/owner/OwnerCampaignsTab";
import { OwnerQueueLogsTab } from "@/components/dashboard/owner/OwnerQueueLogsTab";
import { OwnerSendQueueTab } from "@/components/dashboard/owner/OwnerSendQueueTab";
import { OwnerUnsubscribesTab } from "@/components/dashboard/owner/OwnerUnsubscribesTab";
import { OwnerProfileTab, type OwnerProfileData } from "@/components/dashboard/owner/OwnerProfileTab";
import { OwnerSettingsTab } from "@/components/dashboard/owner/OwnerSettingsTab";
import { AdminSendingRulesTab } from "@/components/dashboard/admin/AdminSendingRulesTab";
import {
  AdminUserInviteDialog,
  AdminUsersTab,
} from "@/components/dashboard/admin/AdminUsersTab";
import { AdminApiDomainTab } from "@/components/dashboard/admin/AdminApiDomainTab";
import { AdminAuditLogTab } from "@/components/dashboard/admin/AdminAuditLogTab";
import { AdminSettingsTab } from "@/components/dashboard/admin/AdminSettingsTab";
import { AdminUnsubscribedTab } from "@/components/dashboard/admin/AdminUnsubscribedTab";
import { AdminProfileTab, type AdminProfileData } from "@/components/dashboard/admin/AdminProfileTab";
import {
  INITIAL_ADMIN_RULES,
  INITIAL_AI_SETTINGS,
  INITIAL_SAVED_EMAILS,
  OWNER_CAMPAIGNS,
  SAMPLE_CONTACTS,
  SAMPLE_FILTERED_CONTACTS,
  type AdminBlockedContact,
  type AdminSendingRules,
  type AdminTab,
  type AdminUserAccount,
  type AISettings,
  type CampaignPreset,
  type ContactRow,
  type DashboardTab,
  type CompanyProfileAttachment,
  type DraftItem,
  type FilteredContactRow,
  type OwnerTab,
  type QueueLogItem,
  type SavedContactList,
  type SavedEmailItem,
} from "@/components/dashboard/types";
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
import { fetchTeamMembers } from "@/lib/supabase/invites";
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

function useDashboardTab<T extends string>(
  defaultTab: T,
  tabs: readonly T[]
) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeTab = tabs.find((tab) => tab === requestedTab) ?? defaultTab;

  const setActiveTab = (tab: T) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === defaultTab) {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }
    const query = params.toString();
    router.push(query ? `/dashboard?${query}` : "/dashboard", {
      scroll: false,
    });
  };

  return [activeTab, setActiveTab] as const;
}

// ─── Owner Workspace ──────────────────────────────────────────────────────────

function OwnerDashboardContent({
  roleLabel,
  onSignOut,
}: {
  roleLabel: string;
  onSignOut: () => void;
}) {

  const [activeTab, setActiveTab] = useDashboardTab<OwnerTab>("overview", [
    "overview",
    "campaigns",
    "queue",
    "sendQueue",
    "bounces",
    "team",
    "profile",
    "settings",
  ]);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfileData>({
    firstName: "Fernando",
    lastName: "Dela Cruz",
    name: "Fernando Dela Cruz",
    title: "Founder & Owner",
    phone: "+63 917 555 0192",
    photo: null,
  });
  const [ownerTeam, setOwnerTeam] = useState<AdminUserAccount[]>([]);
  const [openInviteOnTeam, setOpenInviteOnTeam] = useState(false);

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

  const handleOwnerTabChange = (tab: OwnerTab) => {
    if (tab !== "team") setOpenInviteOnTeam(false);
    setActiveTab(tab);
  };

  const handleOwnerInvite = () => {
    setOpenInviteOnTeam(true);
    setActiveTab("team");
  };

  const handleOwnerSaveUser = (
    payload: Omit<AdminUserAccount, "id">,
    editId?: string
  ) => {
    if (editId) {
      setOwnerTeam((previous) =>
        previous.map((user) => (user.id === editId ? { ...payload, id: editId } : user))
      );
      return;
    }
    setOwnerTeam((previous) => [{ ...payload, id: `owner-user-${Date.now()}` }, ...previous]);
    void fetchTeamMembers()
      .then((members) => setOwnerTeam(members.filter((member) => member.role !== "System Admin")))
      .catch(() => undefined);
  };

  const handleOwnerToggleUserStatus = (id: string) => {
    setOwnerTeam((previous) =>
      previous.map((user) =>
        user.id === id
          ? { ...user, status: user.status === "Active" ? "Disabled" : "Active" }
          : user
      )
    );
  };

  const handleOwnerRemoveUser = (id: string) => {
    setOwnerTeam((previous) => previous.filter((user) => user.id !== id));
  };

  // Owner KPI derived from sample data
  const totalSentWeek = 186;
  const activeCampaigns = OWNER_CAMPAIGNS.filter(
    (c) => c.status === "Running"
  ).length;
  const waitingForCheck = OWNER_CAMPAIGNS.filter(
    (c) => c.status === "Waiting for Check"
  ).length;
  const unsubTotal = 10;

  const ownerTabTitle: Record<OwnerTab, string> = {
    overview: "Overview",
    campaigns: "Active Campaigns",
    queue: "Activity Logs",
    sendQueue: "Send Queue",
    bounces: "Unsubscribes & Bounces",
    team: "Team & Invites",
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
              Operations active
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
              <span className="font-semibold">+18%</span> vs last week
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

          <button type="button" onClick={() => setActiveTab("queue")} className="w-full rounded-[1.35rem] border border-[#E9E3F1] bg-white/90 p-4 text-left shadow-[0_8px_24px_rgba(20,9,42,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-[0_14px_28px_rgba(20,9,42,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 sm:p-5">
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
          <OwnerOverviewTab onTabChange={handleOwnerTabChange} onInviteEmployee={handleOwnerInvite} />
        )}
        {activeTab === "campaigns" && <OwnerCampaignsTab />}
        {activeTab === "queue" && (
          <OwnerQueueLogsTab logs={[]} />
        )}
        {activeTab === "sendQueue" && <OwnerSendQueueTab />}
        {activeTab === "bounces" && <OwnerUnsubscribesTab />}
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
        {activeTab === "profile" && (
          <OwnerProfileTab
            profile={ownerProfile}
            onSave={setOwnerProfile}
            onChangePassword={changeSignedInPassword}
          />
        )}
        {activeTab === "settings" && (
          <OwnerSettingsTab
            onOpenProfile={() => handleOwnerTabChange("profile")}
            onOpenTeam={() => handleOwnerTabChange("team")}
            onOpenCampaigns={() => handleOwnerTabChange("campaigns")}
          />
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

  const [activeTab, setActiveTab] = useDashboardTab<DashboardTab>("dashboard", [
    "dashboard",
    "setup",
    "leads",
    "pending",
    "library",
    "queue",
    "logs",
    "settings",
    "reports",
    "profile",
  ]);
  const [librarySection, setLibrarySection] = useState<"emails" | "contacts">(
    "emails"
  );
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
  const [savedSettingsSnapshot, setSavedSettingsSnapshot] = useState(
    JSON.stringify(INITIAL_AI_SETTINGS)
  );
  const [hasSavedSettings, setHasSavedSettings] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsLastSavedAt, setSettingsLastSavedAt] = useState<string | null>(null);
  const settingsTouched = useRef(false);
  const [campaignPresets, setCampaignPresets] = useState<CampaignPreset[]>([]);
  const [campaignPresetsLoading, setCampaignPresetsLoading] = useState(true);
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [attachmentsAvailable, setAttachmentsAvailable] = useState(true);
  const [richTextAvailable, setRichTextAvailable] = useState(true);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfileAttachment | null>(null);
  const [companyProfileAvailable, setCompanyProfileAvailable] = useState(true);
  const [savedEmails, setSavedEmails] =
    useState<SavedEmailItem[]>(INITIAL_SAVED_EMAILS);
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
    JSON.stringify(settings) !== savedSettingsSnapshot;
  const handleUpdateSettings = (nextSettings: AISettings) => {
    settingsTouched.current = true;
    setSettings(nextSettings);
  };

  useEffect(() => {
    let active = true;
    const loadContactListState = async () => {
      const [lists, selectedListId] = await Promise.all([
        fetchSavedContactLists().catch((loadError: Error) => {
          if (active) showToast(loadError.message);
          return null;
        }),
        fetchSelectedContactListId().catch((loadError: Error) => {
          if (active) showToast(loadError.message);
          return undefined;
        }),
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
        } else {
          void saveSelectedContactListId(null).catch((loadError: Error) => {
            if (active) showToast(loadError.message);
          });
        }
      }
    };
    void loadContactListState();
    fetchCampaignPresets()
      .then((presets) => {
        if (active) setCampaignPresets(presets);
      })
      .catch((loadError: Error) => {
        if (active) showToast(loadError.message);
      })
      .finally(() => {
        if (active) setCampaignPresetsLoading(false);
      });
    fetch("/api/lead-discovery/settings")
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          enabled?: boolean;
          aiSettings?: Partial<AISettings> | null;
          hasSavedSettings?: boolean;
          location?: string;
          industry?: string;
          timeZone?: string;
          dailyLimit?: number;
          updatedAt?: string | null;
          companyProfile?: CompanyProfileAttachment | null;
          companyProfileAvailable?: boolean;
        };
        if (!response.ok) throw new Error(data.error || "Could not load Lead Discovery settings.");
        if (!active) return;
        const aiSettings = data.aiSettings ?? {};
        const requestedDraftCount =
          aiSettings.draftCount ?? data.dailyLimit ?? INITIAL_AI_SETTINGS.draftCount;
        const loadedSettings: AISettings = {
          ...INITIAL_AI_SETTINGS,
          ...aiSettings,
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
        setCompanyProfile(data.companyProfile ?? null);
        setCompanyProfileAvailable(data.companyProfileAvailable !== false);
        setSavedSettingsSnapshot(JSON.stringify(persistedSettings));
        setHasSavedSettings(data.hasSavedSettings === true);
        setSettingsLastSavedAt(data.hasSavedSettings ? data.updatedAt ?? null : null);
        setSettingsLoaded(true);
      })
      .catch((loadError: Error) => {
        if (active) {
          showToast(loadError.message);
          setSettingsLoaded(true);
        }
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

  const recordActivity = (action: string, detail: string) => {
    setAccountActivity((previous) => [
      { id: `activity-${Date.now()}`, action, detail, time: "Just now" },
      ...previous,
    ]);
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
      try {
        await saveSelectedContactListId(newList.id);
        showToast(`Saved contact list "${cleanName}" and remembered it for next time.`);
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
      setSavedContactLists((prev) => prev.filter((item) => item.id !== id));
      if (activeContactListId === id) {
        setActiveContactListId(null);
        setActiveContactListName(null);
        setContacts([]);
        setFilteredContacts([]);
        void saveSelectedContactListId(null).catch((saveError: Error) => showToast(saveError.message));
      }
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
      const contactWithId = await addListContact(listId, newContact);
      setSavedContactLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? { ...list, contacts: [contactWithId, ...list.contacts] }
            : list
        )
      );
      showToast(`Added ${newContact.name} to saved list.`);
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
      }
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : "Could not delete the filtered contact.");
    }
  };

  const persistLeadDiscoverySettings = async (settingsToSave: AISettings) => {
    const response = await fetch("/api/lead-discovery/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enabled: settingsToSave.leadDiscoveryEnabled,
        aiSettings: settingsToSave,
        location: settingsToSave.leadDiscoveryLocation,
        industry: settingsToSave.leadDiscoveryIndustry,
        timeZone: settingsToSave.leadDiscoveryTimezone,
      }),
    });
    const data = await response.json() as { error?: string; updatedAt?: string };
    if (!response.ok) {
      throw new Error(data.error || "Could not save Lead Discovery settings.");
    }
    if (!data.updatedAt) throw new Error("Campaign settings saved without a save timestamp.");
    return data.updatedAt;
  };

  const handleSaveSettings = async () => {
    const settingsToSave = settings;
    setSettingsSaving(true);
    try {
      const updatedAt = await persistLeadDiscoverySettings(settingsToSave);
      setSavedSettingsSnapshot(JSON.stringify(settingsToSave));
      setHasSavedSettings(true);
      setSettingsLastSavedAt(updatedAt);
      showToast("Campaign settings saved.");
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save campaign settings.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSaveCampaignPreset = async (name: string) => {
    const preset = await createCampaignPreset(name, settings);
    setCampaignPresets((previous) => [preset, ...previous]);
    return preset;
  };

  const handleRenameCampaignPreset = async (id: string, name: string) => {
    const preset = await renameCampaignPreset(id, name);
    setCampaignPresets((previous) =>
      previous.map((item) => item.id === preset.id ? preset : item)
    );
    return preset;
  };

  const handleDeleteCampaignPreset = async (id: string) => {
    await deleteCampaignPreset(id);
    setCampaignPresets((previous) => previous.filter((item) => item.id !== id));
  };

  const handleLoadCampaignPreset = (preset: CampaignPreset) => {
    settingsTouched.current = true;
    setSettings({
      ...INITIAL_AI_SETTINGS,
      ...preset.settings,
      draftCount: Math.min(5, Math.max(1, preset.settings.draftCount)),
    });
    showToast(`Loaded "${preset.name}". Save campaign settings to apply it to the workspace.`);
  };

  const handleGenerateCampaignPreview = async (
    previewSettings: Pick<AISettings, "goal" | "tone" | "instructions" | "companyWebsite">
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

  const persistLeadDraftUpdate = (
    id: string,
    updates: {
      status?: "Pending Check" | "Approved" | "Removed";
      subject?: string;
      body?: string;
      bodyHtml?: string;
    }
  ) => {
    void saveLeadDraftUpdate(id, updates).catch((saveError: Error) => showToast(saveError.message));
  };

  const handleUpdateDraft = (id: string, updates: Partial<DraftItem>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
    if (
      updates.subject !== undefined ||
      updates.body !== undefined ||
      updates.bodyHtml !== undefined
    ) {
      persistLeadDraftUpdate(id, {
        subject: updates.subject,
        body: updates.body,
        bodyHtml: updates.bodyHtml ?? undefined,
      });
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
    subject: draft.subject
      .replaceAll("[Name]", draft.name)
      .replaceAll("[Company]", draft.company)
      .replaceAll("[Email]", draft.email),
    body: draft.body
      .replaceAll("[Name]", draft.name)
      .replaceAll("[Company]", draft.company)
      .replaceAll("[Email]", draft.email),
    bodyHtml: draft.bodyHtml
      ?.replaceAll("[Name]", draft.name)
      .replaceAll("[Company]", draft.company)
      .replaceAll("[Email]", draft.email),
  });

  const handleApproveDraft = (id: string, updates?: Partial<DraftItem>) => {
    const draft = drafts.find((d) => d.id === id);
    if (!draft) return;
    const target = resolveDraftMergeFields({ ...draft, ...updates });

    persistLeadDraftUpdate(id, {
      status: "Approved",
      subject: target.subject,
      body: target.body,
      bodyHtml: target.bodyHtml ?? undefined,
    });
    setDrafts((prev) => prev.filter((d) => d.id !== id));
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
    setQueueLogs((prev) => [newLog, ...prev]);
    showToast(`Approved & queued email for ${target.name}.`);
  };

  const handleRejectDraft = (id: string) => {
    const target = drafts.find((d) => d.id === id);
    persistLeadDraftUpdate(id, { status: "Removed" });
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    if (target) {
      showToast(`Removed draft for ${target.name}.`);
    }
  };

  const handleApproveDrafts = (ids: string[]) => {
    const idSet = new Set(ids);
    const targets = drafts
      .filter((d) => idSet.has(d.id))
      .map(resolveDraftMergeFields);
    if (targets.length === 0) return;

    targets.forEach((target) =>
      persistLeadDraftUpdate(target.id, {
        status: "Approved",
        subject: target.subject,
        body: target.body,
        bodyHtml: target.bodyHtml ?? undefined,
      })
    );
    setDrafts((prev) => prev.filter((d) => !idSet.has(d.id)));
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
    setQueueLogs((prev) => [...newLogs, ...prev]);
    showToast(
      `Approved & queued ${targets.length} draft${
        targets.length === 1 ? "" : "s"
      }.`
    );
  };

  const handleRejectDrafts = (ids: string[]) => {
    const idSet = new Set(ids);
    const targets = drafts.filter((d) => idSet.has(d.id));
    if (targets.length === 0) return;

    targets.forEach((target) => persistLeadDraftUpdate(target.id, { status: "Removed" }));
    setDrafts((prev) => prev.filter((d) => !idSet.has(d.id)));
    showToast(
      `Removed ${targets.length} draft${targets.length === 1 ? "" : "s"}.`
    );
  };

  const handleSaveToLibrary = (draft: DraftItem) => {
    const newSaved: SavedEmailItem = {
      id: `s-${Date.now()}`,
      title: `${draft.company} — ${draft.context}`,
      tag: "Website & System Offer",
      subject: draft.subject,
      body: draft.body,
      bodyHtml: draft.bodyHtml ?? undefined,
      createdAt: "Just Saved",
    };
    setSavedEmails((prev) => [newSaved, ...prev]);
    showToast("Saved!");
  };

  const handleSaveQueuedToLibrary = (item: SavedEmailItem) => {
    setSavedEmails((prev) => [item, ...prev]);
    showToast("Saved to library!");
  };

  const handleAddSavedEmail = (
    item: Omit<SavedEmailItem, "id" | "createdAt">
  ) => {
    const newSaved: SavedEmailItem = {
      ...item,
      id: `s-${Date.now()}`,
      createdAt: "Just Saved",
    };
    setSavedEmails((prev) => [newSaved, ...prev]);
    showToast(`Added "${item.title}" to Saved Drafts.`);
  };

  const handleUpdateSavedEmail = (
    id: string,
    updates: Omit<SavedEmailItem, "id" | "createdAt">
  ) => {
    setSavedEmails((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    showToast(`Updated "${updates.title}" in Saved Drafts.`);
  };

  const handleSaveToPendingCheck = async (draft: Omit<DraftItem, "id">) => {
    try {
      const response = await fetch("/api/leads/pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json() as {
        error?: string;
        draft?: DraftItem;
        attachmentsAvailable?: boolean;
      };
      if (!response.ok) {
        throw new Error(data.error || "Could not save the draft to Pending Check.");
      }
      if (!data.draft) {
        throw new Error("The saved draft was missing from the server response.");
      }
      const savedDraft = data.draft;
      if (data.attachmentsAvailable === false) setAttachmentsAvailable(false);
      setDrafts((previous) => [
        savedDraft,
        ...previous.filter((item) => item.id !== savedDraft.id),
      ]);
      setActiveTab("pending");
      showToast(`Added draft for ${savedDraft.name} to Pending Check.`);
      return true;
    } catch (saveError) {
      showToast(saveError instanceof Error ? saveError.message : "Could not save the draft to Pending Check.");
      return false;
    }
  };

  const handleSendManually = (payload: {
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
    setQueueLogs((prev) => [newLog, ...prev]);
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

    setQueueLogs((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "Sent" } : item
      )
    );
    setSentTodayCount((count) => count + 1);
    showToast(`${target.recipient} was marked as sent in the queue.`);
    return { blocked: false };
  };

  const handleMoveQueuedBack = (item: QueueLogItem) => {
    setQueueLogs((prev) => prev.filter((entry) => entry.id !== item.id));
    const draftId = item.draftId ?? `d-recheck-${Date.now()}`;
    if (item.draftId) {
      persistLeadDraftUpdate(item.draftId, {
        status: "Pending Check",
        subject: item.subject,
        body: item.body ?? "",
      });
    }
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
  };

  const handleSaveQueuedChanges = (id: string, subject: string, body: string) => {
    setQueueLogs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, subject, body } : item))
    );
    showToast("Queued draft changes saved.");
  };

  const queuedCount = queueLogs.filter(
    (item) => item.status === "Approved / Queued"
  ).length;

  return (
    <DashboardShell
      activeTab={activeTab}
      onTabChange={(tab) => {
        if (tab === "library") setLibrarySection("contacts");
        setActiveTab(tab);
      }}
      pendingCount={drafts.length}
      queuedCount={queuedCount}
      profileName={profile.name}
      profilePhoto={profile.photo}
      onSignOut={() => {
        recordActivity("Signed out", "Employee workspace logout");
        onSignOut();
      }}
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
            onTabChange={(tab) => {
              if (tab === "library") setLibrarySection("contacts");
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
            onToast={showToast}
            onSavePreset={handleSaveCampaignPreset}
            onRenamePreset={handleRenameCampaignPreset}
            onDeletePreset={handleDeleteCampaignPreset}
            onLoadPreset={handleLoadCampaignPreset}
            onGeneratePreview={handleGenerateCampaignPreview}
            companyProfile={companyProfile}
            companyProfileAvailable={companyProfileAvailable}
            onCompanyProfileChange={setCompanyProfile}
            onOpenSavedLibrary={() => {
              setLibrarySection("contacts");
              setActiveTab("library");
            }}
          />
        )}

        {activeTab === "leads" && (
          <LeadDiscoveryTab
            campaignSettings={settings}
            onCreateDraft={handleSaveToPendingCheck}
            onOpenCampaignSettings={() => setActiveTab("setup")}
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
                categories={emailCategories}
                contacts={contacts}
                onSaveToPendingCheck={handleSaveToPendingCheck}
                onSendManually={handleSendManually}
                onAddSavedEmail={handleAddSavedEmail}
                onUpdateSavedEmail={handleUpdateSavedEmail}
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
            onUpdate={setSettings}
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
}: {
  roleLabel: string;
  onSignOut: () => void;
}) {

  const [activeTab, setActiveTab] = useDashboardTab<AdminTab>("dashboard", [
    "dashboard",
    "rules",
    "users",
    "api",
    "unsubscribed",
    "auditLog",
    "settings",
    "profile",
  ]);
  const [rules, setRules] = useState<AdminSendingRules>(INITIAL_ADMIN_RULES);
  const [users, setUsers] = useState<AdminUserAccount[]>([]);
  const [blockedList, setBlockedList] = useState<AdminBlockedContact[]>([]);
  const [blockedListLoading, setBlockedListLoading] = useState(true);
  const [blockedListError, setBlockedListError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [openAdminInvite, setOpenAdminInvite] = useState(false);
  const [adminProfile, setAdminProfile] = useState<AdminProfileData>({
    id: "ADM-0001",
    firstName: "Marco",
    lastName: "Mendoza",
    name: "Marco Mendoza",
    email: "admin@fsudolab.com",
    phone: "+63 917 555 0101",
    department: "Administration & Workspace",
    photo: null,
  });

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
    fetch("/api/blocked-contacts")
      .then(async (response) => {
        const data = await response.json() as {
          error?: string;
          contacts?: AdminBlockedContact[];
        };
        if (!response.ok) throw new Error(data.error || "Could not load blocked contacts.");
        if (!Array.isArray(data.contacts)) throw new Error("The blocked-contact list response was invalid.");
        if (active) {
          setBlockedList(data.contacts);
          setBlockedListError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setBlockedListError(error instanceof Error ? error.message : "Could not load blocked contacts.");
        }
      })
      .finally(() => {
        if (active) setBlockedListLoading(false);
      });
    return () => {
      active = false;
    };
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

  const handleSaveRules = (updated: AdminSendingRules) => {
    setRules(updated);
    showToast("Default sending rules saved!");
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
    } else {
      setUsers((prev) => [{ ...payload, id: `au-${Date.now()}` }, ...prev]);
      void fetchTeamMembers().then(setUsers).catch(() => undefined);
      showToast(`Invite sent to ${payload.email}. They'll choose their own password.`);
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
  };

  const handleRemoveUser = (id: string) => {
    const target = users.find((u) => u.id === id);
    if (target?.role === "System Admin") return;
    setUsers((prev) => prev.filter((u) => u.id !== id));
    if (target) showToast(`${target.name} was removed from the team.`);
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
      })
      .catch((error: unknown) => {
        showToast(error instanceof Error ? error.message : "Could not add this blocked contact.");
      });
  };

  const activeUsers = users.filter((u) => u.status === "Active");
  const employeeCount = activeUsers.filter((u) => u.role === "Employee").length;
  const ownerCount = activeUsers.filter((u) => u.role === "Owner").length;
  const adminCount = activeUsers.filter((u) => u.role === "System Admin").length;

  const activeWindows = rules.windows.filter((w) => w.active);
  const windowTimesText =
    activeWindows.length > 0
      ? activeWindows.map((w) => w.time).join(", ")
      : "No active windows";

  const adminTabTitle: Record<AdminTab, string> = {
    dashboard: "Dashboard",
    rules: "Sending & Batch Rules",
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
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6D28D9]">Workspace</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#14092A] sm:text-2xl">Workspace at a glance</h2>
          <p className="mt-1 text-sm text-[#64748B]">Manage FSudoLab company settings, team invites, and sending rules from one place.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
          <button type="button" onClick={() => setActiveTab("rules")} className="w-full cursor-pointer rounded-[1.4rem] border border-purple-100/80 bg-white p-4 text-left shadow-[0_12px_34px_rgba(20,9,42,0.07)] transition hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Default Daily Schedule
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 text-[#9333EA]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-lg font-bold text-[#14092A] sm:text-xl">
              {activeWindows.length}x Daily • {rules.contactsPerBatch}/batch
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#475569]">
              {windowTimesText}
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
              All Connected
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              AI Writer &amp; Email Sender active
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
            <div className="relative overflow-hidden rounded-[1.6rem] border border-[#38205F] bg-[#1B1030] p-5 text-white shadow-[0_16px_38px_rgba(27,16,48,0.18)] sm:p-6">
              <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-purple-500/20 blur-3xl" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-400/10 text-purple-200 ring-1 ring-purple-300/20"><Users className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">Team invitations (FSudoLab)</p>
                    <p className="mt-1 text-sm leading-relaxed text-purple-200">Invite employees or owners to join the FSudoLab workspace. They get an email link and choose their own password.</p>
                  </div>
                </div>
                <div className="relative grid shrink-0 gap-2 sm:flex">
                  <button type="button" onClick={handleOpenAdminInvite} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#A855F7] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-950/20 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    <UserPlus className="h-4 w-4" />Invite Member
                  </button>
                  <button type="button" onClick={() => setActiveTab("users")} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    Open Users &amp; Permissions
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
                <h3 className="text-base font-bold text-[#14092A]">Company / Workspace</h3>
                <p className="mt-1 text-sm text-[#64748B]">Details shown in your workspace and future team invites.</p>
                <label className="mt-4 block text-sm font-semibold text-[#14092A]">
                  Company Name
                  <input value="FSudoLab" readOnly className="mt-2 w-full cursor-not-allowed rounded-xl border border-purple-100 bg-slate-50 px-3.5 py-3 text-sm font-normal text-[#64748B]" />
                </label>
                <label className="mt-4 block text-sm font-semibold text-[#14092A]">
                  Company Website
                  <input placeholder="https://example.com" className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" />
                </label>
                <label className="mt-4 block text-sm font-semibold text-[#14092A]">
                  Company Description
                  <textarea rows={3} placeholder="What does your company do?" className="mt-2 w-full resize-y rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" />
                </label>
              </div>

              <div className="rounded-[1.6rem] border border-purple-100 bg-white p-5 shadow-[0_12px_34px_rgba(20,9,42,0.07)] sm:p-6">
                <h3 className="text-base font-bold text-[#14092A]">Workspace Setup</h3>
                <p className="mt-1 text-sm text-[#64748B]">Useful details for company email outreach and team access.</p>
                <label className="mt-4 block text-sm font-semibold text-[#14092A]">
                  Company Sending Address
                  <input defaultValue="hello@fsudolab.com" className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" />
                </label>
                <label className="mt-4 block text-sm font-semibold text-[#14092A]">
                  Industry / Type
                  <input placeholder="e.g., Software, healthcare, retail" className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" />
                </label>
              </div>
            </div>
          </section>
        )}
        {activeTab === "rules" && (
          <AdminSendingRulesTab rules={rules} onSaveRules={handleSaveRules} />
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
        {activeTab === "auditLog" && <AdminAuditLogTab />}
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
    };
  }, [router]);

  const handleSignOut = () => {
    void signOut().then(() => {
      router.replace("/login");
      router.refresh();
    });
  };

  if (checkingSession || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8FF] text-sm font-medium text-[#475569]">
        Loading aeMAIL Dashboard...
      </div>
    );
  }

  if (session.role === "owner") {
    return <OwnerDashboardContent roleLabel={session.label} onSignOut={handleSignOut} />;
  }
  if (session.role === "admin") {
    return <AdminDashboardContent roleLabel={session.label} onSignOut={handleSignOut} />;
  }
  return (
    <EmployeeDashboardContent
      roleLabel={session.label}
      onSignOut={handleSignOut}
      initialProfile={{
        employeeId: session.employeeId,
        firstName: session.firstName,
        lastName: session.lastName,
        name: session.fullName,
        photo: session.photo,
        photoPath: session.photoPath,
        photoError: session.photoError,
        photoFile: null,
        photoRemoved: false,
        email: session.email,
        phone: session.phone,
        department: session.department,
      }}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8FF] text-sm font-medium text-[#475569]">
          Loading aeMAIL Dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
