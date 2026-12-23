import { AUTO_DISCOVERY_INDUSTRY } from "@/lib/lead-discovery";
import { DEFAULT_COMPANY_PORTFOLIO_WEBSITE } from "@/lib/campaign-defaults";
import {
  DEFAULT_CAMPAIGN_GOAL_OPTIONS,
  DEFAULT_WRITING_TONE_OPTIONS,
} from "@/lib/campaign-options";

export type DashboardTab =
  | "dashboard"
  | "setup"
  | "leads"
  | "pending"
  | "library"
  | "queue"
  | "logs"
  | "settings"
  | "reports"
  | "profile";

export type OwnerTab =
  | "overview"
  | "campaigns"
  | "queue"
  | "sendQueue"
  | "bounces"
  | "team"
  | "reports"
  | "profile"
  | "settings";

export type AdminTab =
  | "dashboard"
  | "users"
  | "api"
  | "unsubscribed"
  | "auditLog"
  | "settings"
  | "profile";

export type DraftCategory =
  | "Retail & Stores"
  | "Clinics & Services"
  | "Logistics & Operations";

export type SavedEmailTag =
  | "Website & System Offer"
  | "Follow-Up"
  | "Partnership"
  | (string & {});

export type SavedEmailLeadSource = "exa_search" | "manual";

export interface ContactRow {
  id: string;
  name: string;
  email: string;
  company: string;
  context: string;
}

export interface FilteredContactRow {
  id: string;
  name: string;
  email: string;
  company: string;
  reason: "Duplicate Email" | "Unsubscribed";
}

export interface SavedContactList {
  id: string;
  name: string;
  uploadedAt: string;
  contacts: ContactRow[];
  filteredContacts: FilteredContactRow[];
}

export interface DraftAttachment {
  id: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  storagePath: string;
  createdAt: string;
  sourceType?: "draft" | "campaign_default";
}

export interface CompanyProfileAttachment {
  id: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  updatedAt: string;
  isOwnerDefault?: boolean;
  copiedFromOwner?: boolean;
}

export interface DraftItem {
  id: string;
  name: string;
  email: string;
  company: string;
  context: string;
  category?: DraftCategory;
  subject: string;
  body: string;
  bodyHtml?: string | null;
  attachments?: DraftAttachment[];
}

export const LEAD_DISCOVERY_RESULT_MARKER = "Lead Discovery Result: ";

export interface LeadDiscoveryResultSnapshot {
  company: string;
  title: string;
  sourceUrl: string;
  officialWebsite: boolean;
  businessSummary: string | null;
  productsServices: string[];
  opportunity: string;
  location: string | null;
  contactMethods: string[];
  businessEmail: string;
  contactEmail: string | null;
  emailSource: string | null;
  phoneNumbers: string[];
  socialLinks: Array<{ platform: string; url: string }>;
  contactInfoSource: string | null;
  observedCapabilities: Array<{ feature: string; evidence: string }>;
  workflowEvidence?: string;
  sourceText: string;
}

export interface SavedEmailItem {
  id: string;
  title: string;
  tag: SavedEmailTag;
  leadSource: SavedEmailLeadSource;
  subject: string;
  body: string;
  bodyHtml?: string;
  createdAt: string;
}

export type QueueStatus = "Approved / Queued" | "Sent" | "Failed";

export interface QueueLogItem {
  id: string;
  recipient: string;
  email: string;
  company: string;
  subject: string;
  body?: string;
  scheduledBatch: string;
  status: QueueStatus;
  timestamp?: string;
  sortAt?: string;
  failureReason?: string;
  checkedBy?: string;
  checkedByName?: string;
  checkedByRole?: "Owner" | "Employee";
  draftId?: string;
  attachments?: DraftAttachment[];
}

export interface OwnerPendingDraftItem {
  id: string;
  name: string;
  email: string;
  company: string;
  subject: string;
  body: string;
  bodyHtml?: string;
  campaignName: string;
  createdAt: string;
}

export interface AccountActivity {
  id: string;
  action: string;
  detail: string;
  time: string;
  sortAt?: string;
}

export type AdminAuditArea =
  | "Users & permissions"
  | "Sending rules"
  | "API connections"
  | "Suppression list"
  | "Admin settings";

export type AdminAuditActivityType =
  | "Team & access"
  | "Configuration"
  | "Protection"
  | "Notifications";

export interface AdminAuditEvent {
  id: string;
  actorName: string;
  action: string;
  area: AdminAuditArea;
  activityType: AdminAuditActivityType;
  target: string;
  details: string;
  previousValue: string;
  newValue: string;
  time: string;
  sortAt?: string;
}

export interface OwnerAccountActivity extends AccountActivity {
  actorId: string;
  actorName: string;
  actorRole: "Owner" | "Employee";
}

export interface AISettings {
  goal: string;
  tone: string;
  campaignGoalOptions: string[];
  writingToneOptions: string[];
  instructions: string;
  companyName: string;
  companyDescription: string;
  companyWebsite: string;
  companyPortfolioWebsite: string;
  leadDiscoveryRules: string;
  leadDiscoveryEnabled: boolean;
  leadDiscoveryLocation: string;
  leadDiscoveryIndustry: string;
  leadDiscoveryTimezone: string;
  draftCount: number;
  contactsPerBatch: number;
  sendingTimes: string;
}

export interface CampaignPreset {
  id: string;
  name: string;
  settings: AISettings;
  updatedAt: string;
}

export const SAMPLE_CONTACTS: ContactRow[] = [
  {
    id: "c-1",
    name: "Marco Reyes",
    email: "marco@reyeshardware.ph",
    company: "Reyes Hardware",
    context: "Local retail store in Malolos",
  },
  {
    id: "c-2",
    name: "Angela Cruz",
    email: "angela@bulacandental.ph",
    company: "Bulacan Dental Care",
    context: "Clinic needing online booking",
  },
  {
    id: "c-3",
    name: "Paolo Santos",
    email: "paolo@santoslogistics.ph",
    company: "Santos Logistics",
    context: "Delivery & fleet tracking",
  },
  {
    id: "c-4",
    name: "Liza Mendoza",
    email: "liza@meycauayanbakery.ph",
    company: "Mendoza Bakehouse",
    context: "Artisan bakery in Meycauayan",
  },
  {
    id: "c-5",
    name: "Ramon Villanueva",
    email: "ramon@baliwagbuilders.ph",
    company: "Baliwag Builders Supply",
    context: "Construction & hardware supplier",
  },
  {
    id: "c-6",
    name: "Therese Bautista",
    email: "therese@stamariaoptometry.ph",
    company: "Sta. Maria Eye Clinic",
    context: "Optometry clinic & appointments",
  },
  {
    id: "c-7",
    name: "Dennis Pascual",
    email: "dennis@plaridelprint.ph",
    company: "Plaridel Print Hub",
    context: "Commercial printing & signage",
  },
  {
    id: "c-8",
    name: "Camille Soriano",
    email: "camille@guiguintofarms.ph",
    company: "Guiguinto Garden & Supply",
    context: "Landscaping & wholesale plants",
  },
];

export const SAMPLE_FILTERED_CONTACTS: FilteredContactRow[] = [
  {
    id: "fc-1",
    name: "Marco Reyes",
    email: "marco@reyeshardware.ph",
    company: "Reyes Hardware",
    reason: "Duplicate Email",
  },
  {
    id: "fc-2",
    name: "Paolo Santos",
    email: "paolo@santoslogistics.ph",
    company: "Santos Logistics",
    reason: "Duplicate Email",
  },
  {
    id: "fc-3",
    name: "Kevin Navarro",
    email: "kevin@navarrotrading.ph",
    company: "Navarro Trading",
    reason: "Unsubscribed",
  },
];

export const INITIAL_SAVED_CONTACT_LISTS: SavedContactList[] = [
  {
    id: "scl-1",
    name: "FSudoLab_Bulacan_Leads.csv",
    uploadedAt: "2 days ago",
    contacts: [
      ...SAMPLE_CONTACTS,
      {
        id: "c-9",
        name: "Jerome Tolentino",
        email: "jerome@bocauemotorworks.ph",
        company: "Bocaue Motorworks",
        context: "Auto repair & parts shop",
      },
      {
        id: "c-10",
        name: "Grace De Leon",
        email: "grace@marilaocatering.ph",
        company: "Marilao Events & Catering",
        context: "Event booking & menu inquiries",
      },
      {
        id: "c-11",
        name: "Noel Evangelista",
        email: "noel@sjdmpharmacy.ph",
        company: "SJDM Community Pharmacy",
        context: "Local pharmacy chain",
      },
      {
        id: "c-12",
        name: "Patricia Ramos",
        email: "patricia@calumpitwoodcraft.ph",
        company: "Calumpit Woodcraft",
        context: "Custom furniture maker",
      },
    ],
    filteredContacts: SAMPLE_FILTERED_CONTACTS,
  },
  {
    id: "scl-2",
    name: "Malolos_Clinics_2026.csv",
    uploadedAt: "Last week",
    contacts: [
      {
        id: "mc-1",
        name: "Dr. Angela Cruz",
        email: "angela@bulacandental.ph",
        company: "Bulacan Dental Care",
        context: "Dental clinic in Malolos",
      },
      {
        id: "mc-2",
        name: "Dr. Rafael Mercado",
        email: "rafael@malolosmed.ph",
        company: "Malolos Family Medical",
        context: "General practice & lab tests",
      },
      {
        id: "mc-3",
        name: "Dra. Clarisse Ong",
        email: "clarisse@barasoainderma.ph",
        company: "Barasoain Derma Studio",
        context: "Skin care & dermatology",
      },
      {
        id: "mc-4",
        name: "Dr. Victor Alcaraz",
        email: "victor@malolosvet.ph",
        company: "Malolos Pet & Vet Clinic",
        context: "Veterinary clinic & grooming",
      },
      {
        id: "mc-5",
        name: "Dra. Bianca Lim",
        email: "bianca@centropedia.ph",
        company: "Centro Pediatrics",
        context: "Pediatric clinic near capitol",
      },
      {
        id: "mc-6",
        name: "Dr. Kenneth Yu",
        email: "kenneth@malolosortho.ph",
        company: "Malolos Ortho & Rehab",
        context: "Physical therapy & rehab",
      },
      {
        id: "mc-7",
        name: "Dra. Elaine Flores",
        email: "elaine@bulacaneye.ph",
        company: "Bulacan Vision Center",
        context: "Optical & eye checkups",
      },
      {
        id: "mc-8",
        name: "Dr. Adrian Castro",
        email: "adrian@castrodental.ph",
        company: "Castro Orthodontics",
        context: "Braces & cosmetic dentistry",
      },
    ],
    filteredContacts: [
      {
        id: "mcf-1",
        name: "Dr. Rafael Mercado",
        email: "rafael@malolosmed.ph",
        company: "Malolos Family Medical",
        reason: "Duplicate Email",
      },
      {
        id: "mcf-2",
        name: "Hannah Vergara",
        email: "hannah@vergarapharma.ph",
        company: "Vergara Pharma",
        reason: "Unsubscribed",
      },
    ],
  },
];

export const INITIAL_AI_SETTINGS: AISettings = {
  goal: "Website & Web System Offer",
  tone: "Friendly & Professional",
  campaignGoalOptions: [...DEFAULT_CAMPAIGN_GOAL_OPTIONS],
  writingToneOptions: [...DEFAULT_WRITING_TONE_OPTIONS],
  instructions:
    "Introduce FSudoLab, a Bulacan-based web and software development team. Keep it short and ask for a quick chat.",
  companyName: "FSudoLab",
  companyDescription: "",
  companyWebsite: "",
  companyPortfolioWebsite: DEFAULT_COMPANY_PORTFOLIO_WEBSITE,
  leadDiscoveryRules: "",
  leadDiscoveryEnabled: false,
  leadDiscoveryLocation: "Philippines",
  leadDiscoveryIndustry: AUTO_DISCOVERY_INDUSTRY,
  leadDiscoveryTimezone: "Asia/Manila",
  draftCount: 5,
  contactsPerBatch: 10,
  sendingTimes: "9:00 AM, 1:00 PM, 4:00 PM",
};

// ─── Owner Workspace Types ───────────────────────────────────────────────────

export type OwnerCampaignStatus =
  | "Running"
  | "Waiting for Check"
  | "Completed"
  | "Paused";

export interface OwnerCampaignItem {
  id: string;
  name: string;
  goal: string;
  createdBy: string;
  checkedBy: string;
  batchSchedule: string;
  sent: number;
  total: number;
  status: OwnerCampaignStatus;
  aiTone: string;
  sampleSubject: string;
  sampleBody: string;
}

export type UnsubscribeReason = "Unsubscribed" | "Invalid / Bounced";

export interface UnsubscribeItem {
  id: string;
  email: string;
  company: string;
  reason: UnsubscribeReason;
  dateRecorded: string;
  protected: boolean;
}

// ─── Owner Sample Data ────────────────────────────────────────────────────────

export const OWNER_CAMPAIGNS: OwnerCampaignItem[] = [
  {
    id: "oc-1",
    name: "Bulacan Retail Outreach — Dec 2026",
    goal: "Website & Web System Offer",
    createdBy: "Maria Santos",
    checkedBy: "Juan dela Cruz",
    batchSchedule: "9:00 AM, 1:00 PM",
    sent: 24,
    total: 30,
    status: "Running",
    aiTone: "Friendly & Professional",
    sampleSubject: "Custom Website & Software Solutions for Your Business",
    sampleBody:
      "Hi [Name],\n\nWe're reaching out from FSudoLab, a Bulacan-based software development team. We help local businesses grow online through fast, easy-to-use websites.\n\nWould you like a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-2",
    name: "Clinic Booking Push — Dec 2026",
    goal: "Clinic Online Booking System",
    createdBy: "Ana Reyes",
    checkedBy: "Juan dela Cruz",
    batchSchedule: "9:00 AM, 4:00 PM",
    sent: 18,
    total: 20,
    status: "Completed",
    aiTone: "Warm & Caring",
    sampleSubject: "Simple Online Appointment System for [Company]",
    sampleBody:
      "Hi [Name],\n\nWe build clean, mobile-friendly clinic websites with easy online booking so patients can reserve slots without long phone queues.\n\nWould you like to see a quick demo for [Company]?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-3",
    name: "Logistics & Fleet Pilot — Dec 2026",
    goal: "Dispatch & Delivery Tracker",
    createdBy: "Carlo Mendez",
    checkedBy: "Maria Santos",
    batchSchedule: "1:00 PM",
    sent: 5,
    total: 15,
    status: "Waiting for Check",
    aiTone: "Direct & Clear",
    sampleSubject: "Simple Dispatch & Delivery Tracker for [Company]",
    sampleBody:
      "Hi [Name],\n\nWe build easy-to-use web portals for delivery and logistics teams to track trips, drivers, and client updates in real time.\n\nWould you like to chat this week?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-4",
    name: "Follow-Up Sequence — Nov 2026",
    goal: "Follow-Up & Re-engagement",
    createdBy: "Maria Santos",
    checkedBy: "Ana Reyes",
    batchSchedule: "9:00 AM, 1:00 PM, 4:00 PM",
    sent: 30,
    total: 30,
    status: "Completed",
    aiTone: "Friendly & Professional",
    sampleSubject: "Quick follow-up from FSudoLab",
    sampleBody:
      "Hi [Name],\n\nJust checking in on my earlier note about helping [Company] with a custom website or software tool.\n\nIf now isn't the right time, no problem at all. Otherwise, I'd love to schedule a quick 15-minute chat.\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-5",
    name: "Partnership Outreach — Nov 2026",
    goal: "Agency & Tech Partnership",
    createdBy: "Carlo Mendez",
    checkedBy: "Juan dela Cruz",
    batchSchedule: "1:00 PM",
    sent: 12,
    total: 20,
    status: "Paused",
    aiTone: "Professional & Concise",
    sampleSubject: "Web & Software Development Partner for [Company]",
    sampleBody:
      "Hi [Name],\n\nWe're FSudoLab, a dedicated development team in Bulacan. If your team ever needs extra hands for client websites or custom web apps, we'd love to partner up.\n\nOpen to a quick intro call?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-6",
    name: "Grocery & Food Store Blitz — Nov 2026",
    goal: "Online Order Page Setup",
    createdBy: "Ana Reyes",
    checkedBy: "Maria Santos",
    batchSchedule: "9:00 AM",
    sent: 20,
    total: 20,
    status: "Completed",
    aiTone: "Friendly & Professional",
    sampleSubject: "Same-Day Order Page for [Company]",
    sampleBody:
      "Hi [Name],\n\nWe help neighborhood groceries launch clean online order pages so regular buyers can reserve items for pickup or local delivery.\n\nWould you like to see a quick sample?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-7",
    name: "Hardware & Supplies Nov Campaign",
    goal: "Online Product Catalog",
    createdBy: "Carlo Mendez",
    checkedBy: "Juan dela Cruz",
    batchSchedule: "9:00 AM, 1:00 PM",
    sent: 8,
    total: 25,
    status: "Running",
    aiTone: "Friendly & Professional",
    sampleSubject: "Online Product Catalog & Order Tool for [Company]",
    sampleBody:
      "Hi [Name],\n\nWe help local stores across Bulacan showcase products online and track daily stock in one simple dashboard.\n\nHappy to share a 10-minute walkthrough whenever you're free.\n\nBest,\nFSudoLab Team",
  },
  {
    id: "oc-8",
    name: "Meycauayan Medical Zone Outreach",
    goal: "Patient Scheduling System",
    createdBy: "Maria Santos",
    checkedBy: "Ana Reyes",
    batchSchedule: "9:00 AM, 4:00 PM",
    sent: 0,
    total: 15,
    status: "Waiting for Check",
    aiTone: "Warm & Caring",
    sampleSubject: "Patient Scheduling & Record System for [Company]",
    sampleBody:
      "Hi [Name],\n\nI'm reaching out from FSudoLab in Bulacan. We design simple clinic websites and patient visit logs tailored for growing medical centers.\n\nOpen to a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team",
  },
];

export const OWNER_UNSUBSCRIBES: UnsubscribeItem[] = [
  {
    id: "u-1",
    email: "rafael@old-domain-test.ph",
    company: "Villanueva Print",
    reason: "Invalid / Bounced",
    dateRecorded: "Nov 27, 2024",
    protected: true,
  },
  {
    id: "u-2",
    email: "victor@bounced-example.ph",
    company: "Dizon Auto Repair",
    reason: "Invalid / Bounced",
    dateRecorded: "Nov 27, 2024",
    protected: true,
  },
  {
    id: "u-3",
    email: "mario@marilaoprint.ph",
    company: "Marilao Print Center",
    reason: "Unsubscribed",
    dateRecorded: "Nov 25, 2024",
    protected: true,
  },
  {
    id: "u-4",
    email: "luisa@bocauegrains.ph",
    company: "Bocaue Grains Trading",
    reason: "Unsubscribed",
    dateRecorded: "Nov 24, 2024",
    protected: true,
  },
  {
    id: "u-5",
    email: "test@fakebulacan.ph",
    company: "Unknown",
    reason: "Invalid / Bounced",
    dateRecorded: "Nov 22, 2024",
    protected: true,
  },
  {
    id: "u-6",
    email: "noreply@oldsite.ph",
    company: "Pulilan Electronics",
    reason: "Invalid / Bounced",
    dateRecorded: "Nov 21, 2024",
    protected: true,
  },
  {
    id: "u-7",
    email: "karen@malolosflowers.ph",
    company: "Malolos Flower Shop",
    reason: "Unsubscribed",
    dateRecorded: "Nov 19, 2024",
    protected: true,
  },
  {
    id: "u-8",
    email: "admin@sjdm-co.ph",
    company: "SJDM Commercial",
    reason: "Unsubscribed",
    dateRecorded: "Nov 18, 2024",
    protected: true,
  },
  {
    id: "u-9",
    email: "bounce@example-pampanga.ph",
    company: "Pampanga Export Co.",
    reason: "Invalid / Bounced",
    dateRecorded: "Nov 15, 2024",
    protected: true,
  },
  {
    id: "u-10",
    email: "roberto@nogales-cargo.ph",
    company: "Nogales Cargo",
    reason: "Unsubscribed",
    dateRecorded: "Nov 14, 2024",
    protected: true,
  },
];

// ─── System Admin Workspace Types ─────────────────────────────────────────────

export interface AdminSendingWindow {
  id: string;
  time: string;
  label: string;
  active: boolean;
}

export interface AdminSendingRules {
  contactsPerBatch: number;
  dailyLimit: number;
  minDelaySeconds: number;
  maxDelaySeconds: number;
  requireEmployeeCheck: boolean;
  windows: AdminSendingWindow[];
}

export type AdminUserRole = "Employee" | "Owner" | "System Admin";
export type AdminUserStatus = "Active" | "Invite Sent" | "Disabled";

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: AdminUserRole;
  accessSummary: string;
  status: AdminUserStatus;
  statusReason?: string;
}

export type AdminBlockedSource =
  | "Clicked Unsubscribe Link"
  | "Bounced / Failed"
  | "Added Manually";

export interface AdminBlockedContact {
  id: string;
  email: string;
  company: string;
  reason: AdminBlockedSource;
  reasonDetail?: string;
  dateAdded: string;
}

// ─── System Admin Sample Data ───────────────────────────────────────────────

export const INITIAL_ADMIN_RULES: AdminSendingRules = {
  contactsPerBatch: 10,
  dailyLimit: 30,
  minDelaySeconds: 30,
  maxDelaySeconds: 90,
  requireEmployeeCheck: true,
  windows: [
    { id: "w-1", time: "9:00 AM", label: "Morning Batch", active: true },
    { id: "w-2", time: "1:00 PM", label: "Midday Batch", active: true },
    { id: "w-3", time: "4:00 PM", label: "Afternoon Batch", active: true },
  ],
};

export const INITIAL_ADMIN_USERS: AdminUserAccount[] = [
  {
    id: "au-invite-1",
    name: "Nina Reyes",
    email: "nina@fsudolab.com",
    role: "Employee",
    accessSummary: "Upload CSV, check drafts, manage saved drafts, send batches",
    status: "Invite Sent",
  },
  {
    id: "au-1",
    name: "Sir Fernando",
    email: "fernando@fsudolab.com",
    role: "Owner",
    accessSummary: "View all campaigns, sending logs, and team reports",
    status: "Active",
  },
  {
    id: "au-2",
    name: "System Admin",
    email: "admin@fsudolab.com",
    role: "System Admin",
    accessSummary: "Manage users, API keys, and blocked list",
    status: "Active",
  },
  {
    id: "au-3",
    name: "Maria Santos",
    email: "maria@fsudolab.com",
    role: "Employee",
    accessSummary: "Upload CSV, check drafts, save emails, send batches",
    status: "Active",
  },
  {
    id: "au-4",
    name: "Juan dela Cruz",
    email: "juan@fsudolab.com",
    role: "Employee",
    accessSummary: "Upload CSV, check drafts, save emails, send batches",
    status: "Active",
  },
  {
    id: "au-5",
    name: "Ana Reyes",
    email: "ana@fsudolab.com",
    role: "Employee",
    accessSummary: "Check drafts, manage saved drafts, view queue",
    status: "Active",
  },
  {
    id: "au-6",
    name: "Carlo Mendez",
    email: "carlo@fsudolab.com",
    role: "Employee",
    accessSummary: "Upload CSV, check drafts, send manual follow-ups",
    status: "Active",
  },
  {
    id: "au-7",
    name: "Lorraine Villanueva",
    email: "lorraine@fsudolab.com",
    role: "Employee",
    accessSummary: "Upload CSV, check drafts, save emails",
    status: "Disabled",
  },
  {
    id: "au-8",
    name: "Paolo Mendoza",
    email: "paolo.m@fsudolab.com",
    role: "Employee",
    accessSummary: "Check drafts, view queue & logs",
    status: "Disabled",
  },
];

export const INITIAL_ADMIN_BLOCKED: AdminBlockedContact[] = [
  {
    id: "ab-1",
    email: "rafael@old-domain-test.ph",
    company: "Villanueva Print",
    reason: "Bounced / Failed",
    dateAdded: "Nov 27, 2024",
  },
  {
    id: "ab-2",
    email: "victor@bounced-example.ph",
    company: "Dizon Auto Repair",
    reason: "Bounced / Failed",
    dateAdded: "Nov 27, 2024",
  },
  {
    id: "ab-3",
    email: "mario@marilaoprint.ph",
    company: "Marilao Print Center",
    reason: "Clicked Unsubscribe Link",
    dateAdded: "Nov 25, 2024",
  },
  {
    id: "ab-4",
    email: "luisa@bocauegrains.ph",
    company: "Bocaue Grains Trading",
    reason: "Clicked Unsubscribe Link",
    dateAdded: "Nov 24, 2024",
  },
  {
    id: "ab-5",
    email: "test@fakebulacan.ph",
    company: "Unknown",
    reason: "Bounced / Failed",
    dateAdded: "Nov 22, 2024",
  },
  {
    id: "ab-6",
    email: "noreply@oldsite.ph",
    company: "Pulilan Electronics",
    reason: "Added Manually",
    dateAdded: "Nov 21, 2024",
  },
  {
    id: "ab-7",
    email: "karen@malolosflowers.ph",
    company: "Malolos Flower Shop",
    reason: "Clicked Unsubscribe Link",
    dateAdded: "Nov 19, 2024",
  },
  {
    id: "ab-8",
    email: "admin@sjdm-co.ph",
    company: "SJDM Commercial",
    reason: "Clicked Unsubscribe Link",
    dateAdded: "Nov 18, 2024",
  },
  {
    id: "ab-9",
    email: "bounce@example-pampanga.ph",
    company: "Pampanga Export Co.",
    reason: "Bounced / Failed",
    dateAdded: "Nov 15, 2024",
  },
  {
    id: "ab-10",
    email: "roberto@nogales-cargo.ph",
    company: "Nogales Cargo",
    reason: "Clicked Unsubscribe Link",
    dateAdded: "Nov 14, 2024",
  },
  {
    id: "ab-11",
    email: "support@do-not-contact.ph",
    company: "Bulacan Glass & Aluminum",
    reason: "Added Manually",
    dateAdded: "Nov 12, 2024",
  },
  {
    id: "ab-12",
    email: "info@closed-store-2023.ph",
    company: "Sta. Maria Bookshop",
    reason: "Bounced / Failed",
    dateAdded: "Nov 10, 2024",
  },
];
