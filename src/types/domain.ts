/**
 * Shared domain contract for SIMSwap SOS.
 * Frontend and backend both import from here. Change only by agreement (see docs/API_CONTRACT.md).
 * IDs are UUID strings. Dates are ISO 8601 strings in UTC.
 */

export const INCIDENT_TYPES = [
  "suspected_sim_swap",
  "confirmed_unauthorized_swap",
  "lost_or_stolen_phone",
  "network_outage",
  "unsure",
] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];

export const INCIDENT_STATUSES = [
  "draft",
  "submitted",
  "analyzing",
  "action_required",
  "in_progress",
  "awaiting_response",
  "resolved",
  "closed",
  "failed_analysis",
] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const CONFIRMATION_STATES = [
  "unconfirmed",
  "provider_confirmed",
  "provider_denied",
  "not_applicable",
] as const;
export type ConfirmationState = (typeof CONFIRMATION_STATES)[number];

export const ACTION_STATUSES = ["not_started", "in_progress", "completed", "blocked"] as const;
export type ActionStatus = (typeof ACTION_STATUSES)[number];

export const PRIORITIES = ["urgent", "high", "normal", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** Where a piece of information came from. Always shown in the UI. */
export const PROVENANCE = ["reported", "extracted", "official_source", "ai_suggestion", "system"] as const;
export type Provenance = (typeof PROVENANCE)[number];

export const CONFIDENCE = ["high", "medium", "low"] as const;
export type Confidence = (typeof CONFIDENCE)[number];

export const EXTRACTION_STATUSES = ["not_started", "processing", "needs_review", "reviewed", "failed"] as const;
export type ExtractionStatus = (typeof EXTRACTION_STATUSES)[number];

export const EVENT_TYPES = [
  "service_lost",
  "provider_contacted",
  "provider_response",
  "complaint_reference",
  "account_recovery",
  "follow_up",
  "other",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const DEPENDENCY_GROUPS = [
  "banking",
  "email",
  "social",
  "messaging",
  "shopping",
  "work_school",
  "other",
] as const;
export type DependencyGroup = (typeof DEPENDENCY_GROUPS)[number];

export const DEPENDENCY_STATUSES = ["not_checked", "secured", "needs_attention"] as const;
export type DependencyStatus = (typeof DEPENDENCY_STATUSES)[number];

export const RECIPIENT_TYPES = ["mobile_provider", "regulator", "bank", "other"] as const;
export type RecipientType = (typeof RECIPIENT_TYPES)[number];

export const REVIEW_STATUSES = ["draft", "reviewed", "copied"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const SOURCE_STATUSES = ["current", "superseded", "needs_review"] as const;
export type SourceStatus = (typeof SOURCE_STATUSES)[number];

// ---------- Entities ----------

export interface Incident {
  id: string;
  user_id: string;
  incident_type: IncidentType;
  status: IncidentStatus;
  confirmation_state: ConfirmationState;
  provider_name: string | null;
  occurred_at: string | null; // null = user is not sure
  occurred_at_uncertain: boolean;
  user_description: string;
  has_number_access: boolean | null;
  reference_number: string | null;
  summary: IncidentSummary | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

export interface Evidence {
  id: string;
  incident_id: string;
  file_name: string | null; // null for manual notes
  mime_type: string | null;
  size_bytes: number | null;
  description: string;
  event_at: string | null;
  extracted_text: string | null;
  extraction_status: ExtractionStatus;
  extraction_confidence: Confidence | null;
  provenance: Extract<Provenance, "reported" | "extracted">;
  created_at: string;
}

export interface ExtractedFact {
  id: string;
  incident_id: string;
  field: string; // e.g. provider_name, reference_number, event_date
  value: string;
  source_evidence_id: string | null;
  confidence: Confidence;
  review_state: "pending" | "accepted" | "corrected" | "rejected";
  corrected_value: string | null;
}

export interface TimelineEvent {
  id: string;
  incident_id: string;
  event_type: EventType;
  description: string;
  event_at: string | null;
  provenance: Provenance;
  confidence: Confidence | null;
  source_evidence_id: string | null;
  created_at: string;
}

export interface RecoveryAction {
  id: string;
  incident_id: string;
  title: string;
  why_it_matters: string;
  prepare: string[]; // information the user may need ready
  priority: Priority;
  status: ActionStatus;
  source: SourceCitation | null; // null => general guidance, must be labelled as such
  notes: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface IdentityDependency {
  id: string;
  incident_id: string;
  service_name: string;
  group: DependencyGroup;
  status: DependencyStatus;
  notes: string | null;
  created_at: string;
}

export interface ComplaintDraft {
  id: string;
  incident_id: string;
  recipient_type: RecipientType;
  subject: string;
  draft_content: string;
  missing_fields: string[];
  sources: SourceCitation[];
  review_status: ReviewStatus;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeSource {
  id: string;
  organization: string;
  title: string;
  url: string;
  published_at: string | null;
  last_checked_at: string;
  source_status: SourceStatus;
  topic_tags: string[];
  excerpt: string | null;
}

/** Citation shape shown beside any guidance. */
export interface SourceCitation {
  source_id: string;
  organization: string;
  title: string;
  url: string;
  section: string | null;
  excerpt: string | null;
  last_checked_at: string;
  source_status: SourceStatus;
}

export interface IncidentSummary {
  reported: string[];
  evidence_available: string[];
  uncertain: string[];
  done: string[];
  missing: string[];
  warnings: string[];
  model: string | null;
  generated_at: string;
}

/** Full case returned by GET /api/incidents/:id */
export interface IncidentDetail {
  incident: Incident;
  evidence: Evidence[];
  facts: ExtractedFact[];
  timeline: TimelineEvent[];
  actions: RecoveryAction[];
  dependencies: IdentityDependency[];
  complaints: ComplaintDraft[];
}

export interface Profile {
  id: string;
  display_name: string | null;
  email: string | null;
}
