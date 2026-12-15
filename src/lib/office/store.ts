import type { IncidentType } from "@/types/domain";
import type { ProviderId } from "./catalog";

/**
 * Fictional office case queue for the prototype, stored in this browser only.
 * No real customers, phone numbers or records are used.
 */

export const OFFICE_STATUSES = ["new", "in_review", "waiting_customer", "resolved"] as const;
export type OfficeCaseStatus = (typeof OFFICE_STATUSES)[number];

export const OFFICE_DECISIONS = ["none", "confirmed_unauthorized", "no_replacement"] as const;
export type OfficeDecision = (typeof OFFICE_DECISIONS)[number];

export type CustomerConfirmation = "unconfirmed" | "provider_confirmed" | "provider_denied";
export type CasePriority = "urgent" | "high" | "normal";

export interface VerificationChecklist {
  ninVerified: boolean;
  biometricsMatched: boolean;
  formReviewed: boolean;
  proxyChecked: boolean;
}

export const CHECKLIST_ITEMS = [
  { key: "ninVerified", label: "NIN checked in the official verification system", required: true },
  { key: "biometricsMatched", label: "Biometric or live photo check passed", required: true },
  { key: "formReviewed", label: "SIM replacement request or form reviewed", required: false },
  { key: "proxyChecked", label: "Proxy authorisation checked (only if a proxy applied)", required: false },
] as const;

export interface OfficeNote {
  id: string;
  at: string;
  author: string;
  text: string;
}

export interface OfficeHistoryItem {
  id: string;
  at: string;
  author: string;
  action: string;
}

export interface OfficeCase {
  id: string;
  providerId: ProviderId;
  customerName: string;
  customerPhone: string;
  incidentType: IncidentType;
  reportedAt: string;
  priority: CasePriority;
  status: OfficeCaseStatus;
  summary: string;
  evidenceSummary: string;
  customerConfirmation: CustomerConfirmation;
  decision: OfficeDecision;
  checklist: VerificationChecklist;
  notes: OfficeNote[];
  history: OfficeHistoryItem[];
  updatedAt: string;
}

export const officeStatusLabels: Record<OfficeCaseStatus, string> = {
  new: "New",
  in_review: "In review",
  waiting_customer: "Waiting on customer",
  resolved: "Resolved",
};

export const officePriorityLabels: Record<CasePriority, string> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
};

export const officeDecisionLabels: Record<OfficeDecision, string> = {
  none: "No decision yet",
  confirmed_unauthorized: "Replacement confirmed (not requested)",
  no_replacement: "No replacement found",
};

const EMPTY_CHECKLIST: VerificationChecklist = {
  ninVerified: false,
  biometricsMatched: false,
  formReviewed: false,
  proxyChecked: false,
};

const DONE_CHECKLIST: VerificationChecklist = {
  ninVerified: true,
  biometricsMatched: true,
  formReviewed: true,
  proxyChecked: true,
};

interface SeedRow {
  id: string;
  providerId: ProviderId;
  customerName: string;
  customerPhone: string;
  incidentType: IncidentType;
  reportedAt: string;
  priority: CasePriority;
  status: OfficeCaseStatus;
  summary: string;
  evidenceSummary: string;
  decision?: OfficeDecision;
  customerConfirmation?: CustomerConfirmation;
  resolvedAt?: string;
  resolvedAction?: string;
}

const SEED_ROWS: SeedRow[] = [
  // MTN Nigeria
  {
    id: "SOS-4101",
    providerId: "mtn",
    customerName: "T. Adeyemi (demo)",
    customerPhone: "0803 ••• 1042",
    incidentType: "suspected_sim_swap",
    reportedAt: "2026-12-15T07:10:00.000Z",
    priority: "urgent",
    status: "new",
    summary:
      "Lost network at 06:40. Customer received a SIM change alert overnight and cannot make calls. Wants the office to check whether a replacement was made.",
    evidenceSummary: "2 items: chat screenshot, provider SMS screenshot",
  },
  {
    id: "SOS-4098",
    providerId: "mtn",
    customerName: "N. Okafor (demo)",
    customerPhone: "0806 ••• 3387",
    incidentType: "lost_or_stolen_phone",
    reportedAt: "2026-12-14T18:25:00.000Z",
    priority: "high",
    status: "in_review",
    summary:
      "Phone stolen at a bus stop. Customer says the SIM was used to request a bank code. Submitted a screenshot of the bank alert.",
    evidenceSummary: "1 item: email screenshot",
  },
  {
    id: "SOS-4077",
    providerId: "mtn",
    customerName: "A. Bello (demo)",
    customerPhone: "0903 ••• 7710",
    incidentType: "confirmed_unauthorized_swap",
    reportedAt: "2026-12-12T11:00:00.000Z",
    priority: "normal",
    status: "resolved",
    summary:
      "Customer visited the office on 12 Dec. A replacement was completed without their request. Office checked NIN and biometrics before recording the decision.",
    evidenceSummary: "3 items: chat screenshot, form photo, note",
    decision: "confirmed_unauthorized",
    customerConfirmation: "provider_confirmed",
    resolvedAt: "2026-12-12T14:20:00.000Z",
    resolvedAction: "Recorded replacement as confirmed (not requested)",
  },

  // Airtel Nigeria
  {
    id: "SOS-4104",
    providerId: "airtel",
    customerName: "C. Eze (demo)",
    customerPhone: "0802 ••• 5521",
    incidentType: "suspected_sim_swap",
    reportedAt: "2026-12-15T05:45:00.000Z",
    priority: "urgent",
    status: "new",
    summary:
      "Network dropped at midnight. A one-time code arrived for an account the customer does not recognise. Uploaded a chat screenshot with the alert.",
    evidenceSummary: "1 item: chat screenshot",
  },
  {
    id: "SOS-4090",
    providerId: "airtel",
    customerName: "F. Musa (demo)",
    customerPhone: "0708 ••• 2204",
    incidentType: "network_outage",
    reportedAt: "2026-12-14T09:30:00.000Z",
    priority: "normal",
    status: "waiting_customer",
    summary:
      "No service for two days in the customer's area. Office asked for a screenshot of the error message before checking the line.",
    evidenceSummary: "0 items so far",
  },
  {
    id: "SOS-4069",
    providerId: "airtel",
    customerName: "B. Adebayo (demo)",
    customerPhone: "0802 ••• 9081",
    incidentType: "lost_or_stolen_phone",
    reportedAt: "2026-12-11T15:05:00.000Z",
    priority: "high",
    status: "resolved",
    summary:
      "Customer thought a replacement had happened after losing a phone. Office records show no SIM replacement on the line.",
    evidenceSummary: "1 item: note",
    decision: "no_replacement",
    customerConfirmation: "provider_denied",
    resolvedAt: "2026-12-11T17:10:00.000Z",
    resolvedAction: "Recorded that no replacement was found",
  },

  // Globacom (Glo)
  {
    id: "SOS-4106",
    providerId: "glo",
    customerName: "U. Nwosu (demo)",
    customerPhone: "0805 ••• 6640",
    incidentType: "suspected_sim_swap",
    reportedAt: "2026-12-15T08:20:00.000Z",
    priority: "high",
    status: "new",
    summary:
      "Calls go to another person. Customer received an alert about a SIM swap and attached an email screenshot and a provider SMS.",
    evidenceSummary: "2 items: email screenshot, provider SMS screenshot",
  },
  {
    id: "SOS-4095",
    providerId: "glo",
    customerName: "K. Lawal (demo)",
    customerPhone: "0905 ••• 1138",
    incidentType: "unsure",
    reportedAt: "2026-12-14T13:10:00.000Z",
    priority: "normal",
    status: "in_review",
    summary:
      "Customer lost service after a phone repair. Not sure whether the SIM was changed. Office is checking the replacement log.",
    evidenceSummary: "1 item: note",
  },
  {
    id: "SOS-4071",
    providerId: "glo",
    customerName: "D. Obi (demo)",
    customerPhone: "0815 ••• 4477",
    incidentType: "confirmed_unauthorized_swap",
    reportedAt: "2026-12-11T10:40:00.000Z",
    priority: "urgent",
    status: "resolved",
    summary:
      "A proxy replacement form on file does not match the customer's details. Office checked NIN and biometrics and recorded the replacement.",
    evidenceSummary: "2 items: form photo, chat screenshot",
    decision: "confirmed_unauthorized",
    customerConfirmation: "provider_confirmed",
    resolvedAt: "2026-12-11T16:05:00.000Z",
    resolvedAction: "Recorded replacement as confirmed (not requested)",
  },

  // 9mobile
  {
    id: "SOS-4108",
    providerId: "9mobile",
    customerName: "M. Ibrahim (demo)",
    customerPhone: "0809 ••• 8025",
    incidentType: "suspected_sim_swap",
    reportedAt: "2026-12-15T06:55:00.000Z",
    priority: "urgent",
    status: "new",
    summary:
      "SIM stopped working. Customer received a bank alert they did not start and uploaded chat and email screenshots.",
    evidenceSummary: "2 items: chat screenshot, email screenshot",
  },
  {
    id: "SOS-4092",
    providerId: "9mobile",
    customerName: "R. Chukwu (demo)",
    customerPhone: "0808 ••• 3916",
    incidentType: "network_outage",
    reportedAt: "2026-12-14T16:00:00.000Z",
    priority: "normal",
    status: "waiting_customer",
    summary:
      "Service has been down since yesterday morning. Customer will send a screenshot of the network error.",
    evidenceSummary: "0 items so far",
  },
  {
    id: "SOS-4074",
    providerId: "9mobile",
    customerName: "H. Sanni (demo)",
    customerPhone: "0818 ••• 7093",
    incidentType: "lost_or_stolen_phone",
    reportedAt: "2026-12-10T12:30:00.000Z",
    priority: "high",
    status: "resolved",
    summary:
      "Customer found the lost phone and asked whether the SIM had been replaced. No replacement is on record for the line.",
    evidenceSummary: "1 item: note",
    decision: "no_replacement",
    customerConfirmation: "provider_denied",
    resolvedAt: "2026-12-10T15:45:00.000Z",
    resolvedAction: "Recorded that no replacement was found",
  },
];

function seedCases(): OfficeCase[] {
  return SEED_ROWS.map((row) => {
    const resolved = row.status === "resolved";
    const history: OfficeHistoryItem[] = [
      {
        id: `${row.id}-h0`,
        at: row.reportedAt,
        author: "Customer app",
        action: "Customer submitted an incident record",
      },
    ];
    if (resolved && row.resolvedAt && row.resolvedAction) {
      history.push({
        id: `${row.id}-h1`,
        at: row.resolvedAt,
        author: "Office staff (demo)",
        action: row.resolvedAction,
      });
    }
    return {
      id: row.id,
      providerId: row.providerId,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      incidentType: row.incidentType,
      reportedAt: row.reportedAt,
      priority: row.priority,
      status: row.status,
      summary: row.summary,
      evidenceSummary: row.evidenceSummary,
      customerConfirmation: row.customerConfirmation ?? "unconfirmed",
      decision: row.decision ?? "none",
      checklist: resolved ? { ...DONE_CHECKLIST } : { ...EMPTY_CHECKLIST },
      notes: [],
      history,
      updatedAt: row.resolvedAt ?? row.reportedAt,
    };
  });
}

const KEY = "sos.office.cases.v1";

export function loadOfficeCases(): OfficeCase[] {
  if (typeof window === "undefined") return seedCases();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OfficeCase[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* fall back to fresh demo cases */
  }
  return seedCases();
}

export function saveOfficeCases(cases: OfficeCase[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cases));
  } catch {
    /* storage may be blocked; changes stay in memory for this visit */
  }
}

export function resetOfficeCases(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function casesForProvider(cases: OfficeCase[], providerId: ProviderId): OfficeCase[] {
  return cases.filter((c) => c.providerId === providerId);
}

export function isCoreVerified(c: OfficeCase): boolean {
  return c.checklist.ninVerified && c.checklist.biometricsMatched;
}
