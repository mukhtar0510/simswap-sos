/**
 * Request / response shapes for the app's own API routes.
 * Success: { data: T }. Failure: { error: { code, message } } with a non-2xx status.
 */
import type {
  ActionStatus,
  ComplaintDraft,
  ConfirmationState,
  DependencyGroup,
  DependencyStatus,
  EventType,
  Evidence,
  ExtractedFact,
  IdentityDependency,
  Incident,
  IncidentDetail,
  IncidentStatus,
  IncidentType,
  KnowledgeSource,
  Profile,
  RecipientType,
  RecoveryAction,
  TimelineEvent,
} from "./domain";

export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "validation_error"
  | "rate_limited"
  | "ai_unavailable"
  | "ai_timeout"
  | "ai_invalid_output"
  | "upload_rejected"
  | "conflict"
  | "internal_error";

export interface ApiError {
  error: { code: ApiErrorCode; message: string };
}
export interface ApiOk<T> {
  data: T;
}
export type ApiResponse<T> = ApiOk<T> | ApiError;

// POST /api/incidents
export interface CreateIncidentRequest {
  incident_type: IncidentType;
  provider_name: string | null;
  occurred_at: string | null;
  occurred_at_uncertain: boolean;
  user_description: string;
  confirmation_state: ConfirmationState;
  has_number_access: boolean | null;
  reference_number: string | null;
}
export type CreateIncidentResponse = ApiOk<Incident>;

// GET /api/incidents
export interface IncidentListItem extends Incident {
  actions_total: number;
  actions_completed: number;
  next_action_title: string | null;
}
export type ListIncidentsResponse = ApiOk<IncidentListItem[]>;

// GET /api/incidents/:id
export type GetIncidentResponse = ApiOk<IncidentDetail>;

// PATCH /api/incidents/:id  (status changes are validated server-side by a transition table)
export interface UpdateIncidentRequest {
  incident_type?: IncidentType;
  status?: IncidentStatus;
  confirmation_state?: ConfirmationState;
  provider_name?: string | null;
  occurred_at?: string | null;
  user_description?: string;
  reference_number?: string | null;
}
export type UpdateIncidentResponse = ApiOk<Incident>;

// DELETE /api/incidents/:id  (deletes the incident, its children and its evidence files)
export type DeleteIncidentResponse = ApiOk<{ id: string }>;

// DELETE /api/account/data  (deletes all of the signed-in user's incidents and files)
export type DeleteAccountDataResponse = ApiOk<{ deleted_incidents: number }>;

// POST /api/incidents/:id/evidence  (multipart/form-data: file?, description, event_at?)
// Text that looks like a password, PIN, OTP, BVN or card number is rejected with validation_error.
export type UploadEvidenceResponse = ApiOk<Evidence>;
// DELETE /api/incidents/:id/evidence/:evidenceId
export type DeleteEvidenceResponse = ApiOk<{ id: string }>;
// GET /api/incidents/:id/evidence/:evidenceId/url  (short-lived signed URL, after ownership check)
export type EvidenceUrlResponse = ApiOk<{ url: string; expires_in: number }>;
// DELETE /api/incidents/:id/dependencies/:depId
export type DeleteDependencyResponse = ApiOk<{ id: string }>;

// POST /api/incidents/:id/events
export interface CreateEventRequest {
  event_type: EventType;
  description: string;
  event_at: string | null;
}
export type CreateEventResponse = ApiOk<TimelineEvent>;

// POST /api/incidents/:id/analyze
export type AnalyzeResponse = ApiOk<IncidentDetail>;

// PATCH /api/incidents/:id/facts/:factId
export interface ReviewFactRequest {
  review_state: "accepted" | "corrected" | "rejected";
  corrected_value?: string | null;
}
export type ReviewFactResponse = ApiOk<ExtractedFact>;

// POST /api/incidents/:id/recovery-plan
export type RecoveryPlanResponse = ApiOk<RecoveryAction[]>;

// PATCH /api/incidents/:id/actions/:actionId
export interface UpdateActionRequest {
  status?: ActionStatus;
  notes?: string | null;
}
export type UpdateActionResponse = ApiOk<RecoveryAction>;

// POST /api/incidents/:id/dependencies
export interface CreateDependencyRequest {
  service_name: string;
  group: DependencyGroup;
  notes?: string | null;
}
// PATCH /api/incidents/:id/dependencies/:depId
export interface UpdateDependencyRequest {
  status?: DependencyStatus;
  notes?: string | null;
}
export type DependencyResponse = ApiOk<IdentityDependency>;

// POST /api/incidents/:id/complaints
export interface CreateComplaintRequest {
  recipient_type: RecipientType;
}
// PATCH /api/incidents/:id/complaints/:complaintId
export interface UpdateComplaintRequest {
  draft_content?: string;
  subject?: string;
  review_status?: "draft" | "reviewed" | "copied";
}
export type ComplaintResponse = ApiOk<ComplaintDraft>;

// GET /api/knowledge/sources?q=
export type ListSourcesResponse = ApiOk<KnowledgeSource[]>;

// GET /api/profile
export type GetProfileResponse = ApiOk<Profile>;
// PATCH /api/profile
export interface UpdateProfileRequest {
  display_name: string | null;
}
export type UpdateProfileResponse = ApiOk<Profile>;

// DELETE /api/account  (deletes all incidents, files, profile AND the auth user; body must confirm)
export interface DeleteAccountRequest {
  confirm: "DELETE";
}
export type DeleteAccountResponse = ApiOk<{ deleted: true }>;

/*
 * Auth routes (route handlers, not JSON APIs):
 * GET /auth/confirm?token_hash=&type=&next=   verifies email links (signup, recovery, email_change) then redirects to `next`
 * GET /auth/callback?code=&next=              PKCE code exchange, then redirects to `next`
 * Failures redirect to /login?error=link_invalid
 * Sign up / sign in / reset request / password update use the Supabase browser client directly.
 */
