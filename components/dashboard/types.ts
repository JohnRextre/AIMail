export type DashboardTab =
  | "dashboard"
  | "setup"
  | "pending"
  | "library"
  | "contacts"
  | "queue"
  | "reports";

export type OwnerTab = "overview" | "campaigns" | "queue" | "bounces";

export type AdminTab = "rules" | "users" | "api" | "unsubscribed";

export type DraftCategory =
  | "Retail & Stores"
  | "Clinics & Services"
  | "Logistics & Operations";

export type SavedEmailTag =
  | "Website & System Offer"
  | "Follow-Up"
  | "Partnership"
  | (string & {});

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

export interface DraftItem {
  id: string;
  name: string;
  email: string;
  company: string;
  context: string;
  category?: DraftCategory;
  subject: string;
  body: string;
}

export interface SavedEmailItem {
  id: string;
  title: string;
  tag: SavedEmailTag;
  subject: string;
  body: string;
  createdAt: string;
}

export type QueueStatus = "Approved / Queued" | "Sent" | "Failed";

export interface QueueLogItem {
  id: string;
  recipient: string;
  email: string;
  company: string;
  subject: string;
  scheduledBatch: string;
  status: QueueStatus;
}

export interface AISettings {
  goal: string;
  tone: string;
  instructions: string;
  draftCount: number;
  contactsPerBatch: number;
  sendingTimes: string;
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
  instructions:
    "Introduce FSudoLab, a Bulacan-based web and software development team. Keep it short and ask for a quick chat.",
  draftCount: 10,
  contactsPerBatch: 10,
  sendingTimes: "9:00 AM, 1:00 PM, 4:00 PM",
};

export const INITIAL_DRAFTS: DraftItem[] = [
  {
    id: "d-1",
    name: "Marco Reyes",
    email: "marco@reyeshardware.ph",
    company: "Reyes Hardware",
    context: "Local retail store",
    category: "Retail & Stores",
    subject: "Custom Website & Software Solutions for Reyes Hardware",
    body: "Hi Marco,\n\nWe're reaching out from FSudoLab, a Bulacan-based software development and web design team. We help local stores like Reyes Hardware grow online with fast, easy-to-use websites and inventory tools.\n\nWould you be open to a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-2",
    name: "Angela Cruz",
    email: "angela@bulacandental.ph",
    company: "Bulacan Dental Care",
    context: "Needs patient booking",
    category: "Clinics & Services",
    subject: "Online Appointment System for Bulacan Dental Care",
    body: "Hi Angela,\n\nI'm writing from FSudoLab in Bulacan. We build clean clinic websites with simple online booking so patients can schedule visits without calling.\n\nWould you like to see a quick sample of how this could work for Bulacan Dental Care?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-3",
    name: "Paolo Santos",
    email: "paolo@santoslogistics.ph",
    company: "Santos Logistics",
    context: "Fleet & delivery",
    category: "Logistics & Operations",
    subject: "Simple Web Tools for Santos Logistics",
    body: "Hi Paolo,\n\nWe're FSudoLab, a Bulacan-based web and software team. We help growing delivery businesses track jobs and manage daily tasks in one simple web dashboard.\n\nLet us know if you'd like a quick chat to share ideas.\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-4",
    name: "Bianca Dela Cruz",
    email: "bianca@maloloshomedepot.ph",
    company: "Malolos Home Depot",
    context: "Hardware & supplies",
    category: "Retail & Stores",
    subject: "Online Product Catalog for Malolos Home Depot",
    body: "Hi Bianca,\n\nWe're FSudoLab, a local web development team in Bulacan. We can build a fast online catalog and inquiry page so contractors and homeowners around Malolos can browse your supplies anytime.\n\nOpen to a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-5",
    name: "Dr. Kenji Mendoza",
    email: "kenji@meycauayanvet.ph",
    company: "Meycauayan Vet Clinic",
    context: "Pet clinic & grooming",
    category: "Clinics & Services",
    subject: "Easy Pet Booking Page for Meycauayan Vet Clinic",
    body: "Hi Dr. Kenji,\n\nGreetings from FSudoLab in Bulacan! We help local clinics set up mobile-friendly websites with online appointment booking for checkups and grooming.\n\nWould you like us to share a quick demo tailored for Meycauayan Vet Clinic?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-6",
    name: "Ramon Garcia",
    email: "ramon@plaridelfreight.ph",
    company: "Plaridel Freight Express",
    context: "Parcel & cargo tracking",
    category: "Logistics & Operations",
    subject: "Custom Dispatch & Tracking Portal for Plaridel Freight",
    body: "Hi Ramon,\n\nWe're reaching out from FSudoLab, a software team based in Bulacan. We build straightforward web portals for cargo teams to log deliveries and update clients in real time.\n\nLet us know if you'd like to explore how this can help Plaridel Freight Express.\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-7",
    name: "Teresita Lim",
    email: "teresita@baliwagfreshmart.ph",
    company: "Baliwag Fresh Mart",
    context: "Grocery & retail",
    category: "Retail & Stores",
    subject: "Same-Day Order Page for Baliwag Fresh Mart",
    body: "Hi Teresita,\n\nWe're FSudoLab from Bulacan. We help neighborhood groceries launch clean online order pages so regular buyers can reserve items for pickup or local delivery.\n\nWould you like to see a quick sample?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-8",
    name: "Dr. Marisol Aquino",
    email: "marisol@sta-maria-eye.ph",
    company: "Sta. Maria Optical Clinic",
    context: "Optical & checkups",
    category: "Clinics & Services",
    subject: "Patient Scheduling & Record System for Sta. Maria Optical",
    body: "Hi Dr. Marisol,\n\nI'm reaching out from FSudoLab in Bulacan. We design simple clinic websites and patient visit logs tailored for growing optical centers.\n\nOpen to a quick 15-minute chat this week?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-9",
    name: "Jericho Tan",
    email: "jericho@marilaocoldchain.ph",
    company: "Marilao Cold Chain",
    context: "Cold storage & delivery",
    category: "Logistics & Operations",
    subject: "Client Booking & Inventory Portal for Marilao Cold Chain",
    body: "Hi Jericho,\n\nWe're FSudoLab, a Bulacan software team. We help cold-storage and delivery teams replace messy spreadsheets with a clean, custom web dashboard.\n\nWould you be interested in a short walkthrough?\n\nBest,\nFSudoLab Team",
  },
  {
    id: "d-10",
    name: "Clarisse Mercado",
    email: "clarisse@guiguintobakeshop.ph",
    company: "Guiguinto Bakeshop",
    context: "Bakery & catering",
    category: "Retail & Stores",
    subject: "Custom Cake & Catering Order Form for Guiguinto Bakeshop",
    body: "Hi Clarisse,\n\nGreetings from FSudoLab in Bulacan! We build fast websites and custom order forms so bakeries can accept advance cake and catering bookings smoothly.\n\nLet us know if you'd like to chat!\n\nBest,\nFSudoLab Team",
  },
];

export const INITIAL_SAVED_EMAILS: SavedEmailItem[] = [
  {
    id: "s-1",
    title: "Custom Website & System Intro",
    tag: "Website & System Offer",
    subject: "Custom Website & Software Solutions for Your Business",
    body: "Hi [Name],\n\nWe're reaching out from FSudoLab, a Bulacan-based software development and web design team. We help businesses grow online through fast, modern, and easy-to-use websites and systems.\n\nWould you like us to build a custom website or web system for your daily operations? Let us know if you'd like to discuss your ideas.\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-2",
    title: "Follow-Up Check-In",
    tag: "Follow-Up",
    subject: "Quick follow-up from FSudoLab",
    body: "Hi [Name],\n\nJust checking in on my earlier note about helping [Company] with a custom website or software tool.\n\nIf now isn't the right time, no problem at all. Otherwise, I'd love to schedule a quick 15-minute chat this week.\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-3",
    title: "Clinic Online Booking Pitch",
    tag: "Website & System Offer",
    subject: "Simple Online Appointment System for [Company]",
    body: "Hi [Name],\n\nWe build clean, mobile-friendly clinic websites with easy online booking so patients can reserve slots without long phone queues.\n\nWould you like to see a quick demo for [Company]?\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-4",
    title: "Retail Store Catalog & Inventory",
    tag: "Website & System Offer",
    subject: "Online Product Catalog & Order Tool for [Company]",
    body: "Hi [Name],\n\nWe help local stores across Bulacan showcase products online and track daily stock in one simple dashboard.\n\nHappy to share a 10-minute walkthrough whenever you're free.\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-5",
    title: "Agency & Local Tech Partnership",
    tag: "Partnership",
    subject: "Web & Software Development Partner for [Company]",
    body: "Hi [Name],\n\nWe're FSudoLab, a dedicated development team in Bulacan. If your team ever needs extra hands for client websites or custom web apps, we'd love to partner up.\n\nOpen to a quick intro call?\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-6",
    title: "Second Follow-Up with Sample Link",
    tag: "Follow-Up",
    subject: "Sharing a quick sample for [Company]",
    body: "Hi [Name],\n\nWanted to share a quick example of a recent website we built for a Bulacan business. Let me know if you'd like something similar for [Company].\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-7",
    title: "Logistics & Fleet Portal Intro",
    tag: "Website & System Offer",
    subject: "Simple Dispatch & Delivery Tracker for [Company]",
    body: "Hi [Name],\n\nWe build easy-to-use web portals for delivery and logistics teams to track trips, drivers, and client updates in real time.\n\nWould you like to chat this week?\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
  {
    id: "s-8",
    title: "Business Association Collaboration",
    tag: "Partnership",
    subject: "Collaborating with [Company] on Digital Tools",
    body: "Hi [Name],\n\nWe'd love to explore partnering with [Company] to help local Bulacan businesses modernize their websites and daily workflows.\n\nLet us know if you're open to a brief coffee chat.\n\nBest,\nFSudoLab Team",
    createdAt: "Saved by Team",
  },
];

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

export type OwnerQueueStatus = "Approved / Queued" | "Sent" | "Failed";

export interface OwnerQueueLogItem {
  id: string;
  recipient: string;
  email: string;
  company: string;
  campaign: string;
  checkedBy: string;
  scheduledBatch: string;
  status: OwnerQueueStatus;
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
    name: "Bulacan Retail Outreach — Nov 2024",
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
    name: "Clinic Booking Push — Nov 2024",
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
    name: "Logistics & Fleet Pilot — Nov 2024",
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
    name: "Follow-Up Sequence — Oct 2024",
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
    name: "Partnership Outreach — Oct 2024",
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
    name: "Grocery & Food Store Blitz — Oct 2024",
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

export const OWNER_QUEUE_LOGS: OwnerQueueLogItem[] = [
  {
    id: "oq-1",
    recipient: "Marco Reyes",
    email: "marco@reyeshardware.ph",
    company: "Reyes Hardware",
    campaign: "Bulacan Retail Outreach — Nov 2024",
    checkedBy: "Juan dela Cruz",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
  },
  {
    id: "oq-2",
    recipient: "Elena Mendoza",
    email: "elena@mendozabakery.ph",
    company: "Mendoza Bakery",
    campaign: "Grocery & Food Store Blitz — Oct 2024",
    checkedBy: "Maria Santos",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
  },
  {
    id: "oq-3",
    recipient: "Angela Cruz",
    email: "angela@bulacandental.ph",
    company: "Bulacan Dental Care",
    campaign: "Clinic Booking Push — Nov 2024",
    checkedBy: "Juan dela Cruz",
    scheduledBatch: "1:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "oq-4",
    recipient: "Rafael Villanueva",
    email: "rafael@old-domain-test.ph",
    company: "Villanueva Print",
    campaign: "Partnership Outreach — Oct 2024",
    checkedBy: "Juan dela Cruz",
    scheduledBatch: "9:00 AM Batch",
    status: "Failed",
  },
  {
    id: "oq-5",
    recipient: "Paolo Santos",
    email: "paolo@santoslogistics.ph",
    company: "Santos Logistics",
    campaign: "Logistics & Fleet Pilot — Nov 2024",
    checkedBy: "Maria Santos",
    scheduledBatch: "1:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "oq-6",
    recipient: "Dina Evangelista",
    email: "dina@maloloscatering.ph",
    company: "Malolos Catering Co.",
    campaign: "Grocery & Food Store Blitz — Oct 2024",
    checkedBy: "Ana Reyes",
    scheduledBatch: "4:00 PM Batch",
    status: "Sent",
  },
  {
    id: "oq-7",
    recipient: "Dr. Kenji Mendoza",
    email: "kenji@meycauayanvet.ph",
    company: "Meycauayan Vet Clinic",
    campaign: "Clinic Booking Push — Nov 2024",
    checkedBy: "Juan dela Cruz",
    scheduledBatch: "4:00 PM Batch",
    status: "Sent",
  },
  {
    id: "oq-8",
    recipient: "Teresita Lim",
    email: "teresita@baliwagfreshmart.ph",
    company: "Baliwag Fresh Mart",
    campaign: "Grocery & Food Store Blitz — Oct 2024",
    checkedBy: "Ana Reyes",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
  },
  {
    id: "oq-9",
    recipient: "Bianca Dela Cruz",
    email: "bianca@maloloshomedepot.ph",
    company: "Malolos Home Depot",
    campaign: "Hardware & Supplies Nov Campaign",
    checkedBy: "Juan dela Cruz",
    scheduledBatch: "1:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "oq-10",
    recipient: "Victor Dizon",
    email: "victor@bounced-example.ph",
    company: "Dizon Auto Repair",
    campaign: "Bulacan Retail Outreach — Nov 2024",
    checkedBy: "Maria Santos",
    scheduledBatch: "9:00 AM Batch",
    status: "Failed",
  },
  {
    id: "oq-11",
    recipient: "Jericho Tan",
    email: "jericho@marilaocoldchain.ph",
    company: "Marilao Cold Chain",
    campaign: "Logistics & Fleet Pilot — Nov 2024",
    checkedBy: "Maria Santos",
    scheduledBatch: "4:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "oq-12",
    recipient: "Grace Soriano",
    email: "grace@pulilanpharmacy.ph",
    company: "Pulilan Care Pharmacy",
    campaign: "Clinic Booking Push — Nov 2024",
    checkedBy: "Ana Reyes",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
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

export const INITIAL_QUEUE_LOGS: QueueLogItem[] = [
  {
    id: "q-1",
    recipient: "Elena Mendoza",
    email: "elena@mendozabakery.ph",
    company: "Mendoza Bakery",
    subject: "Online Ordering Website for Mendoza Bakery",
    scheduledBatch: "1:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "q-2",
    recipient: "Carlos Bautista",
    email: "carlos@bautistabuilders.ph",
    company: "Bautista Builders",
    subject: "Project Portfolio Website for Bautista Builders",
    scheduledBatch: "1:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "q-3",
    recipient: "Liza Navarro",
    email: "liza@navarrotrading.ph",
    company: "Navarro Trading",
    subject: "Custom Inventory Tool for Navarro Trading",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
  },
  {
    id: "q-4",
    recipient: "Rafael Villanueva",
    email: "rafael@old-domain-test.ph",
    company: "Villanueva Print",
    subject: "Website & Print Quote Tool for Villanueva Print",
    scheduledBatch: "9:00 AM Batch",
    status: "Failed",
  },
  {
    id: "q-5",
    recipient: "Dina Evangelista",
    email: "dina@maloloscatering.ph",
    company: "Malolos Catering Co.",
    subject: "Event Booking Website for Malolos Catering Co.",
    scheduledBatch: "4:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "q-6",
    recipient: "Mateo Pangilinan",
    email: "mateo@bocauesteel.ph",
    company: "Bocaue Steel Supply",
    subject: "Quote Request Portal for Bocaue Steel Supply",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
  },
  {
    id: "q-7",
    recipient: "Grace Soriano",
    email: "grace@pulilanpharmacy.ph",
    company: "Pulilan Care Pharmacy",
    subject: "Online Refill & Pickup Page for Pulilan Care",
    scheduledBatch: "9:00 AM Batch",
    status: "Sent",
  },
  {
    id: "q-8",
    recipient: "Noel Castro",
    email: "noel@calumpitwoodworks.ph",
    company: "Calumpit Woodworks",
    subject: "Custom Furniture Catalog for Calumpit Woodworks",
    scheduledBatch: "4:00 PM Batch",
    status: "Approved / Queued",
  },
  {
    id: "q-9",
    recipient: "Hannah Pascual",
    email: "hannah@sjdmfitness.ph",
    company: "SJDM Fitness Hub",
    subject: "Member Check-In & Class Schedule App",
    scheduledBatch: "1:00 PM Batch",
    status: "Sent",
  },
  {
    id: "q-10",
    recipient: "Victor Dizon",
    email: "victor@bounced-example.ph",
    company: "Dizon Auto Repair",
    subject: "Service Booking Page for Dizon Auto Repair",
    scheduledBatch: "9:00 AM Batch",
    status: "Failed",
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
export type AdminUserStatus = "Active" | "Disabled";

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: AdminUserRole;
  accessSummary: string;
  status: AdminUserStatus;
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
    accessSummary: "Manage sending rules, users, API keys, and blocked list",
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
    accessSummary: "Check drafts, manage saved email library, view queue",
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
