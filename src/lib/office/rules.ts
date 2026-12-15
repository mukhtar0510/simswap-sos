/**
 * Pure office case rules shared by the server API and the browser demo store.
 * Keep this module free of server-only or browser-only imports.
 */
import type {
  OfficeCaseMessage,
  OfficeCasePriority,
  OfficeCaseStatus,
  OfficeConfirmationState,
  OfficeMessageChannel,
  OfficeMessageDirection,
  OfficeRole,
  OfficeVerificationDecision,
} from "@/types/office";

export const officeStatusLabels: Record<OfficeCaseStatus, string> = {
  new: "New",
  open: "Open",
  waiting_customer: "Waiting on customer",
  resolved: "Resolved",
  closed: "Closed",
};

export const officePriorityLabels: Record<OfficeCasePriority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
};

export const officeRoleLabels: Record<OfficeRole, string> = {
  agent: "Agent",
  supervisor: "Supervisor",
  office_admin: "Office admin",
};

export const officeDecisionLabels: Record<OfficeVerificationDecision, string> = {
  none: "No verification recorded",
  replacement_confirmed_unauthorized: "Replacement confirmed (not requested)",
  no_replacement_found: "No replacement found",
  unable_to_verify: "Unable to verify",
};

export const officeConfirmationLabels: Record<OfficeConfirmationState, string> = {
  unconfirmed: "Not confirmed by office",
  provider_confirmed: "Office confirmed unauthorized replacement",
  provider_denied: "Office found no replacement",
};

export const officeChannelLabels: Record<OfficeMessageChannel, string> = {
  email: "Email",
  sms: "SMS",
  phone: "Phone call",
  in_person: "In person",
};

export const officeDirectionLabels: Record<OfficeMessageDirection, string> = {
  outbound: "To customer",
  inbound: "From customer",
};

/** Allowed manual status moves. Resolving a case must go through a verification decision. */
export const CASE_STATUS_TRANSITIONS: Record<OfficeCaseStatus, OfficeCaseStatus[]> = {
  new: ["open", "waiting_customer"],
  open: ["waiting_customer", "closed"],
  waiting_customer: ["open", "closed"],
  resolved: ["open", "closed"],
  closed: ["open"],
};

export function canTransitionCaseStatus(from: OfficeCaseStatus, to: OfficeCaseStatus): boolean {
  return CASE_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Closing a case or reopening a closed/resolved case needs a supervisor or office admin. */
export function needsSupervisorForStatus(from: OfficeCaseStatus, to: OfficeCaseStatus): boolean {
  if (to === "closed") return true;
  if (from === "closed") return true;
  if (from === "resolved" && to === "open") return true;
  return false;
}

export function canAssignOthers(role: OfficeRole): boolean {
  return role === "supervisor" || role === "office_admin";
}

export function isConclusiveDecision(decision: OfficeVerificationDecision): boolean {
  return decision === "replacement_confirmed_unauthorized" || decision === "no_replacement_found";
}

/** NIN and biometric checks are required before a conclusive verification decision. */
export function isCoreVerified(c: Pick<OfficeCaseVerifyFields, "verification_checked_nin" | "verification_checked_biometrics">): boolean {
  return c.verification_checked_nin && c.verification_checked_biometrics;
}

interface OfficeCaseVerifyFields {
  verification_checked_nin: boolean;
  verification_checked_biometrics: boolean;
}

export function confirmationForDecision(decision: OfficeVerificationDecision): OfficeConfirmationState {
  if (decision === "replacement_confirmed_unauthorized") return "provider_confirmed";
  if (decision === "no_replacement_found") return "provider_denied";
  return "unconfirmed";
}

export interface MessageTemplate {
  key: string;
  label: string;
  subject: string;
  body: string;
}

/** Starting points for staff replies. Staff edit the text before logging it. */
export const OFFICE_MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    key: "ask_info",
    label: "Ask for information",
    subject: "More information needed for your SIM case",
    body: "Hello, thank you for contacting our office about your SIM case. To continue the check, please send a screenshot or clear details of the message you received, the time it happened, and the number affected. Do not send your PIN, OTP, password or BVN.",
  },
  {
    key: "acknowledge",
    label: "Acknowledge report",
    subject: "We received your SIM case",
    body: "Hello, our office has received your SIM case and is checking it through our official process. We will contact you again when there is an update. Do not share your PIN, OTP, password or BVN with anyone.",
  },
  {
    key: "share_outcome",
    label: "Share outcome",
    subject: "Update on your SIM case",
    body: "Hello, our office has completed the checks on your SIM case and recorded the outcome through our official process. Please follow the next steps given to you by the office. If you need more help, reply through the same official channel.",
  },
];

export function canEditAssignment(
  role: OfficeRole,
  caseAssigneeId: string | null,
  staffId: string,
): boolean {
  return canAssignOthers(role) || caseAssigneeId === null || caseAssigneeId === staffId;
}

export function assignableStaffIds(
  role: OfficeRole,
  caseAssigneeId: string | null,
  staffId: string,
  directoryIds: string[],
): string[] {
  if (canAssignOthers(role)) return directoryIds;
  if (caseAssigneeId === null || caseAssigneeId === staffId) return [staffId];
  return [];
}

export function messageAwaitingReply(direction: OfficeMessageDirection, awaitReply: boolean): boolean {
  return direction === "outbound" && awaitReply;
}

export type { OfficeCaseMessage };
