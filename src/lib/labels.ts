import type {
  ActionStatus,
  Confidence,
  ConfirmationState,
  DependencyGroup,
  DependencyStatus,
  EventType,
  ExtractionStatus,
  IncidentStatus,
  IncidentType,
  Priority,
  Provenance,
  RecipientType,
  ReviewStatus,
  SourceStatus,
} from "@/types/domain";
import type { ApiErrorCode } from "@/types/api";

export const incidentTypeLabels: Record<IncidentType, string> = {
  suspected_sim_swap: "Suspected unauthorized SIM replacement",
  confirmed_unauthorized_swap: "Provider-confirmed unauthorized replacement",
  lost_or_stolen_phone: "Lost or stolen phone",
  network_outage: "Network or service outage",
  unsure: "I'm not sure",
};

export const incidentTypeHints: Record<IncidentType, string> = {
  suspected_sim_swap: "You have warning signs but no reliable confirmation yet.",
  confirmed_unauthorized_swap: "Your provider or another reliable source has told you it happened.",
  lost_or_stolen_phone: "The device is missing. This is not automatically a SIM replacement.",
  network_outage: "Loss of service may have an ordinary network explanation.",
  unsure: "You want help working out what to do first.",
};

export const statusLabels: Record<IncidentStatus, string> = {
  draft: "Draft",
  submitted: "Record created",
  analyzing: "Analyzing",
  action_required: "Action needed",
  in_progress: "In progress",
  awaiting_response: "Waiting for a response",
  resolved: "Resolved (you marked)",
  closed: "Closed",
  failed_analysis: "Analysis failed",
};

export const confirmationLabels: Record<ConfirmationState, string> = {
  unconfirmed: "Not confirmed by provider",
  provider_confirmed: "Provider-confirmed (as you reported)",
  provider_denied: "Provider said no replacement (as you reported)",
  not_applicable: "Not applicable",
};

export const actionStatusLabels: Record<ActionStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  blocked: "Blocked",
};

export const priorityLabels: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
  low: "Low",
};

export const provenanceLabels: Record<Provenance, string> = {
  reported: "Reported by you",
  extracted: "Extracted (needs review)",
  official_source: "Official source",
  ai_suggestion: "AI suggestion",
  system: "System",
};

export const confidenceLabels: Record<Confidence, string> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export const extractionStatusLabels: Record<ExtractionStatus, string> = {
  not_started: "Not analyzed yet",
  processing: "Reading…",
  needs_review: "Needs your review",
  reviewed: "Reviewed",
  failed: "Could not be read",
};

export const eventTypeLabels: Record<EventType, string> = {
  service_lost: "Service lost",
  provider_contacted: "Provider contacted",
  provider_response: "Provider response",
  complaint_reference: "Complaint reference",
  account_recovery: "Account recovery step",
  follow_up: "Follow-up",
  other: "Other",
};

export const dependencyGroupLabels: Record<DependencyGroup, string> = {
  banking: "Banking and financial services",
  email: "Primary email",
  social: "Social accounts",
  messaging: "Messaging services",
  shopping: "Shopping and delivery",
  work_school: "Work or school",
  other: "Other services",
};

export const dependencyStatusLabels: Record<DependencyStatus, string> = {
  not_checked: "Not checked yet",
  // Deliberately not "secured": the app cannot verify account security.
  secured: "Recovery steps done (you confirmed)",
  needs_attention: "Needs attention",
};

export const recipientLabels: Record<RecipientType, string> = {
  mobile_provider: "Mobile provider",
  regulator: "Regulator",
  bank: "Bank",
  other: "Other recipient",
};

export const reviewStatusLabels: Record<ReviewStatus, string> = {
  draft: "Draft",
  reviewed: "Reviewed by you",
  copied: "Copied",
};

export const sourceStatusLabels: Record<SourceStatus, string> = {
  current: "Current",
  superseded: "Superseded",
  needs_review: "Needs review",
};

export const factFieldLabels: Record<string, string> = {
  provider_name: "Provider name",
  reference_number: "Reference number",
  event_date: "Event date",
  message_type: "Document type",
  sender: "Sender",
};

export function factFieldLabel(field: string): string {
  return factFieldLabels[field] ?? field.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export const errorMessages: Record<ApiErrorCode, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  forbidden: "You do not have access to this.",
  not_found: "We could not find that.",
  validation_error: "Some details are not valid. Check them and try again.",
  rate_limited: "Too many requests. Wait a moment and try again.",
  ai_unavailable: "The AI assistant is not available right now. Try again later.",
  ai_timeout: "The analysis took too long. Try again.",
  ai_invalid_output: "The analysis could not be completed. Try again.",
  upload_rejected: "That file was not accepted.",
  conflict: "That change is not allowed right now.",
  internal_error: "Something went wrong on our side. Try again.",
};
