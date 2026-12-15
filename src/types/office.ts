/**
 * Shared contract for the separate telecom office portal.
 * Success responses are `{ data: T }`, errors are `{ error: { code, message } }`.
 * These types are independent from the customer incident workspace.
 */
import type { IncidentType } from "./domain";

export const OFFICE_PROVIDER_IDS = ["mtn", "airtel", "glo", "9mobile"] as const;
export type OfficeProviderId = (typeof OFFICE_PROVIDER_IDS)[number];

export const OFFICE_ROLES = ["agent", "supervisor", "office_admin"] as const;
export type OfficeRole = (typeof OFFICE_ROLES)[number];

export const OFFICE_CASE_STATUSES = ["new", "open", "waiting_customer", "resolved", "closed"] as const;
export type OfficeCaseStatus = (typeof OFFICE_CASE_STATUSES)[number];

export const OFFICE_CASE_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type OfficeCasePriority = (typeof OFFICE_CASE_PRIORITIES)[number];

export const OFFICE_VERIFICATION_DECISIONS = [
  "none",
  "replacement_confirmed_unauthorized",
  "no_replacement_found",
  "unable_to_verify",
] as const;
export type OfficeVerificationDecision = (typeof OFFICE_VERIFICATION_DECISIONS)[number];

/** Decisions a staff member can send in a verification request. */
export const OFFICE_VERIFICATION_CHOICES = [
  "replacement_confirmed_unauthorized",
  "no_replacement_found",
  "unable_to_verify",
] as const;
export type OfficeVerificationChoice = (typeof OFFICE_VERIFICATION_CHOICES)[number];

export const OFFICE_CONFIRMATION_STATES = ["unconfirmed", "provider_confirmed", "provider_denied"] as const;
export type OfficeConfirmationState = (typeof OFFICE_CONFIRMATION_STATES)[number];

export const OFFICE_MESSAGE_DIRECTIONS = ["outbound", "inbound"] as const;
export type OfficeMessageDirection = (typeof OFFICE_MESSAGE_DIRECTIONS)[number];

export const OFFICE_MESSAGE_CHANNELS = ["email", "sms", "phone", "in_person"] as const;
export type OfficeMessageChannel = (typeof OFFICE_MESSAGE_CHANNELS)[number];

export interface OfficeInfo {
  id: string;
  provider_id: OfficeProviderId;
  provider_name: string;
  branch_name: string;
  city: string;
  logo_path: string;
}

export interface OfficeStaffMember {
  id: string;
  office_id: string;
  full_name: string;
  email: string;
  role: OfficeRole;
  active: boolean;
}

export interface OfficeMe {
  staff: OfficeStaffMember;
  office: OfficeInfo;
}

export interface OfficeCase {
  id: string;
  case_ref: string;
  office_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  incident_type: IncidentType;
  priority: OfficeCasePriority;
  status: OfficeCaseStatus;
  summary: string;
  evidence_summary: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  verification_decision: OfficeVerificationDecision;
  verification_checked_nin: boolean;
  verification_checked_biometrics: boolean;
  verification_checked_form: boolean;
  verification_checked_proxy: boolean;
  verified_by: string | null;
  verified_by_name: string | null;
  verified_at: string | null;
  verification_note: string | null;
  customer_confirmation_state: OfficeConfirmationState;
  created_by: string | null;
  created_by_name: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  messages_count: number;
  notes_count: number;
}

export interface OfficeCaseMessage {
  id: string;
  case_id: string;
  direction: OfficeMessageDirection;
  channel: OfficeMessageChannel;
  subject: string | null;
  body: string;
  author_staff_id: string | null;
  author_name: string;
  created_at: string;
}

export interface OfficeCaseNote {
  id: string;
  case_id: string;
  body: string;
  author_staff_id: string | null;
  author_name: string;
  created_at: string;
}

export interface OfficeAuditEvent {
  id: string;
  case_id: string;
  office_id: string;
  actor_staff_id: string | null;
  actor_name: string;
  actor_role: string;
  action: string;
  summary: string;
  metadata: Record<string, string | number | boolean | null>;
  created_at: string;
}

export interface OfficeCaseDetail {
  case: OfficeCase;
  messages: OfficeCaseMessage[];
  notes: OfficeCaseNote[];
  events: OfficeAuditEvent[];
}

// ---------- request bodies ----------

export interface CreateOfficeCaseRequest {
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  incident_type: IncidentType;
  priority: OfficeCasePriority;
  summary: string;
  evidence_summary: string | null;
}

export interface UpdateOfficeCaseRequest {
  status?: "open" | "waiting_customer" | "closed";
  priority?: OfficeCasePriority;
}

export interface AssignOfficeCaseRequest {
  assignee_id: string | null;
}

export interface CreateOfficeMessageRequest {
  direction: OfficeMessageDirection;
  channel: OfficeMessageChannel;
  subject: string | null;
  body: string;
  await_reply: boolean;
}

export interface CreateOfficeNoteRequest {
  body: string;
}

export interface RecordOfficeVerificationRequest {
  decision: OfficeVerificationChoice;
  checked_nin: boolean;
  checked_biometrics: boolean;
  checked_form: boolean;
  checked_proxy: boolean;
  note: string | null;
}
