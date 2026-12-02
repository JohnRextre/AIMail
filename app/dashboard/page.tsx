"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Clock,
  Filter,
  KeyRound,
  Layers,
  MailCheck,
  Send,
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
import { ReportsTab } from "@/components/dashboard/ReportsTab";
import { OwnerOverviewTab } from "@/components/dashboard/owner/OwnerOverviewTab";
import { OwnerCampaignsTab } from "@/components/dashboard/owner/OwnerCampaignsTab";
import { OwnerQueueLogsTab } from "@/components/dashboard/owner/OwnerQueueLogsTab";
import { OwnerUnsubscribesTab } from "@/components/dashboard/owner/OwnerUnsubscribesTab";
import { AdminSendingRulesTab } from "@/components/dashboard/admin/AdminSendingRulesTab";
import { AdminUsersTab } from "@/components/dashboard/admin/AdminUsersTab";
import { AdminApiDomainTab } from "@/components/dashboard/admin/AdminApiDomainTab";
import { AdminUnsubscribedTab } from "@/components/dashboard/admin/AdminUnsubscribedTab";
import {
  INITIAL_ADMIN_BLOCKED,
  INITIAL_ADMIN_RULES,
  INITIAL_ADMIN_USERS,
  INITIAL_AI_SETTINGS,
  INITIAL_DRAFTS,
  INITIAL_QUEUE_LOGS,
  INITIAL_SAVED_CONTACT_LISTS,
  INITIAL_SAVED_EMAILS,
  OWNER_CAMPAIGNS,
  SAMPLE_CONTACTS,
  SAMPLE_FILTERED_CONTACTS,
  type AdminBlockedContact,
  type AdminSendingRules,
  type AdminTab,
  type AdminUserAccount,
  type AISettings,
  type ContactRow,
  type DashboardTab,
  type DraftItem,
  type FilteredContactRow,
  type OwnerTab,
  type QueueLogItem,
  type SavedContactList,
  type SavedEmailItem,
} from "@/components/dashboard/types";

function getRoleLabel(roleParam: string | null): string {
  if (roleParam === "owner") return "Sir Fernando";
  if (roleParam === "admin") return "System Admin • FSudoLab";
  return "Employee • FSudoLab";
}

// ─── Owner Workspace ──────────────────────────────────────────────────────────

function OwnerDashboardContent() {
  const searchParams = useSearchParams();
  const roleLabel = getRoleLabel(searchParams.get("role"));

  const [activeTab, setActiveTab] = useState<OwnerTab>("overview");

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
    queue: "Queue & Sending Logs",
    bounces: "Unsubscribes & Bounces",
  };

  return (
    <OwnerDashboardShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      roleLabel={roleLabel}
      headerTitle={ownerTabTitle[activeTab]}
    >
      {/* Top Summary Stats */}
      <FadeIn delay={0}>
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-emerald-500 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Total Sent This Week
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <Send className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {totalSentWeek}
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              +18% vs last week
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-[#6D28D9] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Active Campaigns
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#6D28D9]">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {activeCampaigns}
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">Running now</p>
          </div>

          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-amber-500 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Waiting for Check
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {waitingForCheck}
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              Needs employee review
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-slate-400 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Unsubscribes & Bounces
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <UserX className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {unsubTotal}
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              Auto-blocked from future sends
            </p>
          </div>
        </div>
      </FadeIn>

      {/* Active Tab Content */}
      <FadeIn delay={100}>
        {activeTab === "overview" && (
          <OwnerOverviewTab onTabChange={setActiveTab} />
        )}
        {activeTab === "campaigns" && <OwnerCampaignsTab />}
        {activeTab === "queue" && <OwnerQueueLogsTab />}
        {activeTab === "bounces" && <OwnerUnsubscribesTab />}
      </FadeIn>
    </OwnerDashboardShell>
  );
}

// ─── Employee Workspace ───────────────────────────────────────────────────────

function EmployeeDashboardContent() {
  const searchParams = useSearchParams();
  const roleLabel = getRoleLabel(searchParams.get("role"));

  const [activeTab, setActiveTab] = useState<DashboardTab>("dashboard");
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<
    FilteredContactRow[]
  >([]);
  const [activeContactListName, setActiveContactListName] = useState<
    string | null
  >(null);
  const [savedContactLists, setSavedContactLists] = useState<
    SavedContactList[]
  >(INITIAL_SAVED_CONTACT_LISTS);
  const [settings, setSettings] = useState<AISettings>(INITIAL_AI_SETTINGS);
  const [drafts, setDrafts] = useState<DraftItem[]>(INITIAL_DRAFTS);
  const [savedEmails, setSavedEmails] =
    useState<SavedEmailItem[]>(INITIAL_SAVED_EMAILS);
  const [queueLogs, setQueueLogs] =
    useState<QueueLogItem[]>(INITIAL_QUEUE_LOGS);
  const [sentTodayCount, setSentTodayCount] = useState<number>(24);
  const [toast, setToast] = useState<string | null>(null);
  const [generatedCounter, setGeneratedCounter] = useState(1);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  const handleLoadSampleContacts = (fileName?: string) => {
    setContacts(SAMPLE_CONTACTS);
    setFilteredContacts(SAMPLE_FILTERED_CONTACTS);
    setActiveContactListName(fileName ?? "fsudolab_leads_sample.csv");
    showToast("Sample FSudoLab leads loaded and cleaned.");
  };

  const handleLoadSavedContactList = (list: SavedContactList) => {
    setContacts(list.contacts);
    setFilteredContacts(list.filteredContacts);
    setActiveContactListName(list.name);
    showToast(
      `Loaded "${list.name}" (${list.contacts.length} valid contacts).`
    );
  };

  const handleSaveContactList = (name: string) => {
    if (contacts.length === 0) return;
    const cleanName = name.trim() || `Contact_List_${Date.now()}.csv`;
    const newList: SavedContactList = {
      id: `scl-${Date.now()}`,
      name: cleanName,
      uploadedAt: "Just Saved",
      contacts: [...contacts],
      filteredContacts: [...filteredContacts],
    };
    setSavedContactLists((prev) => [newList, ...prev]);
    setActiveContactListName(cleanName);
    showToast(`Saved "${cleanName}" to Saved Contact Lists.`);
  };

  const handleDeleteSavedContactList = (id: string) => {
    setSavedContactLists((prev) => prev.filter((item) => item.id !== id));
    showToast("Deleted saved contact list.");
  };

  const handleRenameSavedContactList = (id: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const existing = savedContactLists.find((l) => l.id === id);
    setSavedContactLists((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name: trimmed } : item))
    );
    if (existing && activeContactListName === existing.name) {
      setActiveContactListName(trimmed);
    }
    showToast(`Renamed list to "${trimmed}".`);
  };

  const handleAddSavedListContact = (
    listId: string,
    newContact: Omit<ContactRow, "id">
  ) => {
    const contactWithId: ContactRow = {
      ...newContact,
      id: `c-add-${Date.now()}`,
    };
    setSavedContactLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? { ...list, contacts: [contactWithId, ...list.contacts] }
          : list
      )
    );
    showToast(`Added ${newContact.name} to saved list.`);
  };

  const handleUpdateSavedListContact = (
    listId: string,
    contactId: string,
    updates: Partial<ContactRow>
  ) => {
    setSavedContactLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              contacts: list.contacts.map((c) =>
                c.id === contactId ? { ...c, ...updates } : c
              ),
            }
          : list
      )
    );
    showToast("Contact updated.");
  };

  const handleRemoveSavedListContact = (
    listId: string,
    contactId: string,
    reason: FilteredContactRow["reason"]
  ) => {
    const targetList = savedContactLists.find((l) => l.id === listId);
    const target = targetList?.contacts.find((c) => c.id === contactId);
    if (!target) return;

    setSavedContactLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              contacts: list.contacts.filter((c) => c.id !== contactId),
              filteredContacts: [
                {
                  id: `fc-${Date.now()}`,
                  name: target.name,
                  email: target.email,
                  company: target.company,
                  reason,
                },
                ...list.filteredContacts,
              ],
            }
          : list
      )
    );
    showToast(`Removed ${target.name} (${reason}).`);
  };

  const handleRestoreSavedListFilteredContact = (
    listId: string,
    filteredId: string
  ) => {
    const targetList = savedContactLists.find((l) => l.id === listId);
    const target = targetList?.filteredContacts.find((c) => c.id === filteredId);
    if (!target) return;

    setSavedContactLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              filteredContacts: list.filteredContacts.filter(
                (c) => c.id !== filteredId
              ),
              contacts: [
                {
                  id: `c-restored-${Date.now()}`,
                  name: target.name,
                  email: target.email,
                  company: target.company,
                  context: "Restored contact",
                },
                ...list.contacts,
              ],
            }
          : list
      )
    );
    showToast(`Restored ${target.name} to valid contacts.`);
  };

  const handleDeleteSavedListFilteredContact = (
    listId: string,
    filteredId: string
  ) => {
    const targetList = savedContactLists.find((l) => l.id === listId);
    const target = targetList?.filteredContacts.find((c) => c.id === filteredId);
    setSavedContactLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              filteredContacts: list.filteredContacts.filter(
                (c) => c.id !== filteredId
              ),
            }
          : list
      )
    );
    if (target) {
      showToast(`Deleted ${target.name} from filtered list.`);
    }
  };

  const handleUpdateContact = (id: string, updates: Partial<ContactRow>) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    showToast("Contact updated.");
  };

  const handleRemoveContact = (
    id: string,
    reason: FilteredContactRow["reason"]
  ) => {
    const target = contacts.find((c) => c.id === id);
    if (!target) return;
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setFilteredContacts((prev) => [
      {
        id: `fc-${Date.now()}`,
        name: target.name,
        email: target.email,
        company: target.company,
        reason,
      },
      ...prev,
    ]);
    showToast(`Removed ${target.name} (${reason}).`);
  };

  const handleRestoreFilteredContact = (id: string) => {
    const target = filteredContacts.find((c) => c.id === id);
    if (!target) return;
    setFilteredContacts((prev) => prev.filter((c) => c.id !== id));
    setContacts((prev) => [
      {
        id: `c-restored-${Date.now()}`,
        name: target.name,
        email: target.email,
        company: target.company,
        context: "Restored contact",
      },
      ...prev,
    ]);
    showToast(`Restored ${target.name} to valid contacts.`);
  };

  const handleDeleteFilteredContact = (id: string) => {
    const target = filteredContacts.find((c) => c.id === id);
    setFilteredContacts((prev) => prev.filter((c) => c.id !== id));
    if (target) {
      showToast(`Deleted ${target.name} from filtered list.`);
    }
  };

  const createMockDraft = (index: number): DraftItem => ({
    id: `d-gen-${Date.now()}-${index}`,
    name: index % 2 === 0 ? "Carla Lim" : "Miguel Torres",
    email:
      index % 2 === 0
        ? "carla@limclinics.ph"
        : "miguel@torresautoparts.ph",
    company: index % 2 === 0 ? "Lim Medical Clinic" : "Torres Auto Parts",
    context: settings.goal,
    category: index % 2 === 0 ? "Clinics & Services" : "Retail & Stores",
    subject: `${settings.goal}: Custom Web Solutions from FSudoLab`,
    body: `Hi ${
      index % 2 === 0 ? "Carla" : "Miguel"
    },\n\nWe're reaching out from FSudoLab in Bulacan. Based on your ${settings.goal.toLowerCase()} focus (${settings.tone.toLowerCase()} tone), we'd love to help your team with a fast, modern website or custom web tool.\n\nWould you be open to a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team`,
  });

  const handleSaveAndGenerate = () => {
    const nextDraft = createMockDraft(generatedCounter);
    setGeneratedCounter((c) => c + 1);
    setDrafts((prev) => [nextDraft, ...prev]);
    showToast("Settings saved! Added a new AI draft to Pending Check.");
  };

  const handleGenerateExtra = () => {
    const nextDraft = createMockDraft(generatedCounter);
    setGeneratedCounter((c) => c + 1);
    setDrafts((prev) => [nextDraft, ...prev]);
    showToast("1 extra AI draft added to Pending Check.");
  };

  const handleUpdateDraft = (id: string, updates: Partial<DraftItem>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
  };

  const handleApproveDraft = (id: string) => {
    const target = drafts.find((d) => d.id === id);
    if (!target) return;

    setDrafts((prev) => prev.filter((d) => d.id !== id));
    const newLog: QueueLogItem = {
      id: `q-${Date.now()}`,
      recipient: target.name,
      email: target.email,
      company: target.company,
      subject: target.subject,
      scheduledBatch: "1:00 PM Batch",
      status: "Approved / Queued",
    };
    setQueueLogs((prev) => [newLog, ...prev]);
    showToast(`Approved & queued email for ${target.name}.`);
  };

  const handleRejectDraft = (id: string) => {
    const target = drafts.find((d) => d.id === id);
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    if (target) {
      showToast(`Removed draft for ${target.name}.`);
    }
  };

  const handleApproveDrafts = (ids: string[]) => {
    const idSet = new Set(ids);
    const targets = drafts.filter((d) => idSet.has(d.id));
    if (targets.length === 0) return;

    setDrafts((prev) => prev.filter((d) => !idSet.has(d.id)));
    const timestamp = Date.now();
    const newLogs: QueueLogItem[] = targets.map((target, idx) => ({
      id: `q-${timestamp}-${idx}`,
      recipient: target.name,
      email: target.email,
      company: target.company,
      subject: target.subject,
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
      createdAt: "Just Saved",
    };
    setSavedEmails((prev) => [newSaved, ...prev]);
    showToast("Saved!");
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
    showToast(`Added "${item.title}" to Saved Email Library.`);
  };

  const handleUpdateSavedEmail = (
    id: string,
    updates: Omit<SavedEmailItem, "id" | "createdAt">
  ) => {
    setSavedEmails((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    showToast(`Updated "${updates.title}" in Saved Email Library.`);
  };

  const handleSaveToPendingCheck = (draft: Omit<DraftItem, "id">) => {
    const newDraft: DraftItem = {
      ...draft,
      id: `d-lib-${Date.now()}`,
    };
    setDrafts((prev) => [newDraft, ...prev]);
    setActiveTab("pending");
    showToast(`Added draft for ${draft.name} to Pending Check.`);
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
      scheduledBatch: "Manual Send",
      status: "Sent",
    };
    setQueueLogs((prev) => [newLog, ...prev]);
    setSentTodayCount((count) => count + 1);
    showToast("Email sent manually!");
  };

  const queuedCount = queueLogs.filter(
    (item) => item.status === "Approved / Queued"
  ).length;

  return (
    <DashboardShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      pendingCount={drafts.length}
      roleLabel={roleLabel}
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
        activeTab !== "pending" &&
        activeTab !== "library" &&
        activeTab !== "contacts" && (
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

            <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-emerald-500 bg-white p-4 shadow-sm">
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
            onTabChange={setActiveTab}
            onApproveDraft={handleApproveDraft}
            onUpdateDraft={handleUpdateDraft}
            onRejectDraft={handleRejectDraft}
            onSaveToLibrary={handleSaveToLibrary}
          />
        )}

        {activeTab === "setup" && (
          <CampaignSetupTab
            contacts={contacts}
            filteredContacts={filteredContacts}
            activeListName={activeContactListName}
            savedContactLists={savedContactLists}
            onLoadSampleContacts={handleLoadSampleContacts}
            onLoadSavedList={handleLoadSavedContactList}
            onSaveContactList={handleSaveContactList}
            onDeleteSavedList={handleDeleteSavedContactList}
            onUpdateContact={handleUpdateContact}
            onRemoveContact={handleRemoveContact}
            onRestoreFilteredContact={handleRestoreFilteredContact}
            onDeleteFilteredContact={handleDeleteFilteredContact}
            settings={settings}
            onUpdateSettings={setSettings}
            onSaveAndGenerate={handleSaveAndGenerate}
            onGenerateExtra={handleGenerateExtra}
          />
        )}

        {activeTab === "pending" && (
          <PendingCheckTab
            drafts={drafts}
            savedEmails={savedEmails}
            onUpdateDraft={handleUpdateDraft}
            onApproveDraft={handleApproveDraft}
            onRejectDraft={handleRejectDraft}
            onApproveDrafts={handleApproveDrafts}
            onRejectDrafts={handleRejectDrafts}
            onSaveToLibrary={handleSaveToLibrary}
          />
        )}

        {activeTab === "library" && (
          <SavedLibraryTab
            savedEmails={savedEmails}
            contacts={contacts}
            onSaveToPendingCheck={handleSaveToPendingCheck}
            onSendManually={handleSendManually}
            onAddSavedEmail={handleAddSavedEmail}
            onUpdateSavedEmail={handleUpdateSavedEmail}
          />
        )}

        {activeTab === "contacts" && (
          <SavedContactListsTab
            savedContactLists={savedContactLists}
            activeListName={activeContactListName}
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

        {activeTab === "queue" && <QueueLogsTab logs={queueLogs} />}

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

function AdminDashboardContent() {
  const searchParams = useSearchParams();
  const roleLabel = getRoleLabel(searchParams.get("role"));

  const [activeTab, setActiveTab] = useState<AdminTab>("rules");
  const [rules, setRules] = useState<AdminSendingRules>(INITIAL_ADMIN_RULES);
  const [users, setUsers] = useState<AdminUserAccount[]>(INITIAL_ADMIN_USERS);
  const [blockedList, setBlockedList] = useState<AdminBlockedContact[]>(
    INITIAL_ADMIN_BLOCKED
  );
  const [toast, setToast] = useState<string | null>(null);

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
      showToast(`Added ${payload.name} to FSudoLab team.`);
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

  const handleAddBlocked = (email: string, company: string) => {
    const newEntry: AdminBlockedContact = {
      id: `ab-${Date.now()}`,
      email,
      company,
      reason: "Added Manually",
      dateAdded: "Just Now",
    };
    setBlockedList((prev) => [newEntry, ...prev]);
    showToast(`${email} added to Unsubscribed List.`);
  };

  const handleRemoveBlocked = (id: string) => {
    const target = blockedList.find((b) => b.id === id);
    setBlockedList((prev) => prev.filter((b) => b.id !== id));
    if (target) {
      showToast(`Removed ${target.email} from Unsubscribed List.`);
    }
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
    rules: "Sending & Batch Rules",
    users: "Users & Permissions",
    api: "API & Domain Setup",
    unsubscribed: "Unsubscribed List",
  };

  return (
    <AdminDashboardShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      roleLabel={roleLabel}
      headerTitle={adminTabTitle[activeTab]}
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

      {/* Top 4 System Status Cards */}
      <FadeIn delay={0}>
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-[#6D28D9] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Active Team Accounts
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#6D28D9]">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {activeUsers.length} users
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              {employeeCount} Employees • {ownerCount} Owner • {adminCount} Admin
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-[#9333EA] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Default Daily Schedule
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 text-[#9333EA]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {activeWindows.length}x Daily • {rules.contactsPerBatch}/batch
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#475569]">
              {windowTimesText}
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-emerald-500 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Connected Services
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <KeyRound className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              All Connected
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              AI Writer &amp; Email Sender active
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100/80 border-t-4 border-t-slate-400 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Blocked Unsubscribes
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Ban className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14092A]">
              {blockedList.length} contacts
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              Protected from all campaigns
            </p>
          </div>
        </div>
      </FadeIn>

      {/* Active Admin Tab Content */}
      <FadeIn delay={100}>
        {activeTab === "rules" && (
          <AdminSendingRulesTab rules={rules} onSaveRules={handleSaveRules} />
        )}
        {activeTab === "users" && (
          <AdminUsersTab
            users={users}
            onSaveUser={handleSaveUser}
            onToggleUserStatus={handleToggleUserStatus}
          />
        )}
        {activeTab === "api" && <AdminApiDomainTab onNotify={showToast} />}
        {activeTab === "unsubscribed" && (
          <AdminUnsubscribedTab
            contacts={blockedList}
            onAddBlocked={handleAddBlocked}
            onRemoveBlocked={handleRemoveBlocked}
          />
        )}
      </FadeIn>
    </AdminDashboardShell>
  );
}

// ─── Router ───────────────────────────────────────────────────────────────────

function DashboardContent() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role");

  if (role === "owner") {
    return <OwnerDashboardContent />;
  }
  if (role === "admin") {
    return <AdminDashboardContent />;
  }
  return <EmployeeDashboardContent />;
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
