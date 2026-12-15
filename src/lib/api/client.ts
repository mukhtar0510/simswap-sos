import { isDemoMode } from "@/lib/supabase/config";
import { ApiClientError } from "./errors";
import * as mock from "./mock";
import type {
  ApiErrorCode,
  ApiResponse,
  CreateComplaintRequest,
  CreateDependencyRequest,
  CreateEventRequest,
  CreateIncidentRequest,
  DeleteAccountRequest,
  IncidentListItem,
  ReviewFactRequest,
  UpdateActionRequest,
  UpdateComplaintRequest,
  UpdateDependencyRequest,
  UpdateIncidentRequest,
  UpdateProfileRequest,
} from "@/types/api";
import type {
  ComplaintDraft,
  Evidence,
  ExtractedFact,
  IdentityDependency,
  Incident,
  IncidentDetail,
  KnowledgeSource,
  Profile,
  RecoveryAction,
  TimelineEvent,
} from "@/types/domain";

export { ApiClientError } from "./errors";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiClientError("internal_error", "Could not reach the server. Check your connection.", 0);
  }
  return parse<T>(res.status, await res.text(), retryAfterOf(res.headers.get("Retry-After")));
}

function retryAfterOf(h: string | null): number | undefined {
  const n = h ? Number.parseInt(h, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parse<T>(status: number, text: string, retryAfter?: number): T {
  let json: ApiResponse<T> | null = null;
  try {
    json = text ? (JSON.parse(text) as ApiResponse<T>) : null;
  } catch {
    json = null;
  }
  if (json && "error" in json) {
    throw new ApiClientError(json.error.code, json.error.message, status, retryAfter);
  }
  if (status === 413) throw new ApiClientError("upload_rejected", "File is too large (maximum 4 MB).", 413);
  if (status === 429) throw new ApiClientError("rate_limited", "Too many requests.", 429, retryAfter);
  if (status < 200 || status >= 300 || !json) {
    const code: ApiErrorCode = status === 401 ? "unauthorized" : status === 404 ? "not_found" : "internal_error";
    throw new ApiClientError(code, "The request failed. Try again.", status);
  }
  return json.data;
}

const base = (id: string) => `/api/incidents/${encodeURIComponent(id)}`;

export function listIncidents(): Promise<IncidentListItem[]> {
  return isDemoMode() ? mock.listIncidents() : request("GET", "/api/incidents");
}
export function getIncident(id: string): Promise<IncidentDetail> {
  return isDemoMode() ? mock.getIncident(id) : request("GET", base(id));
}
export function createIncident(body: CreateIncidentRequest): Promise<Incident> {
  return isDemoMode() ? mock.createIncident(body) : request("POST", "/api/incidents", body);
}
export function updateIncident(id: string, body: UpdateIncidentRequest): Promise<Incident> {
  return isDemoMode() ? mock.updateIncident(id, body) : request("PATCH", base(id), body);
}

/** Multipart upload with progress via XMLHttpRequest (fetch has no upload progress). */
export function uploadEvidence(id: string, form: FormData, onProgress?: (pct: number) => void): Promise<Evidence> {
  if (isDemoMode()) return mock.uploadEvidence(id, form, onProgress);
  return new Promise<Evidence>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${base(id)}/evidence`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new ApiClientError("internal_error", "Upload failed. Check your connection.", 0));
    xhr.onabort = () => reject(new ApiClientError("internal_error", "Upload cancelled.", 0));
    xhr.onload = () => {
      try {
        resolve(parse<Evidence>(xhr.status, xhr.responseText, retryAfterOf(xhr.getResponseHeader("Retry-After"))));
      } catch (e) {
        reject(e);
      }
    };
    xhr.send(form);
  });
}
export function deleteEvidence(id: string, evidenceId: string): Promise<{ id: string }> {
  return isDemoMode() ? mock.deleteEvidence(id, evidenceId) : request("DELETE", `${base(id)}/evidence/${encodeURIComponent(evidenceId)}`);
}

export function createEvent(id: string, body: CreateEventRequest): Promise<TimelineEvent> {
  return isDemoMode() ? mock.createEvent(id, body) : request("POST", `${base(id)}/events`, body);
}
export function analyzeIncident(id: string): Promise<IncidentDetail> {
  return isDemoMode() ? mock.analyzeIncident(id) : request("POST", `${base(id)}/analyze`);
}
export function reviewFact(id: string, factId: string, body: ReviewFactRequest): Promise<ExtractedFact> {
  return isDemoMode() ? mock.reviewFact(id, factId, body) : request("PATCH", `${base(id)}/facts/${encodeURIComponent(factId)}`, body);
}
export function generateRecoveryPlan(id: string): Promise<RecoveryAction[]> {
  return isDemoMode() ? mock.generateRecoveryPlan(id) : request("POST", `${base(id)}/recovery-plan`);
}
export function updateAction(id: string, actionId: string, body: UpdateActionRequest): Promise<RecoveryAction> {
  return isDemoMode() ? mock.updateAction(id, actionId, body) : request("PATCH", `${base(id)}/actions/${encodeURIComponent(actionId)}`, body);
}

export function createDependency(id: string, body: CreateDependencyRequest): Promise<IdentityDependency> {
  return isDemoMode() ? mock.createDependency(id, body) : request("POST", `${base(id)}/dependencies`, body);
}
export function updateDependency(id: string, depId: string, body: UpdateDependencyRequest): Promise<IdentityDependency> {
  return isDemoMode() ? mock.updateDependency(id, depId, body) : request("PATCH", `${base(id)}/dependencies/${encodeURIComponent(depId)}`, body);
}
export function deleteDependency(id: string, depId: string): Promise<{ id: string }> {
  return isDemoMode() ? mock.deleteDependency(id, depId) : request("DELETE", `${base(id)}/dependencies/${encodeURIComponent(depId)}`);
}

export function createComplaint(id: string, body: CreateComplaintRequest): Promise<ComplaintDraft> {
  return isDemoMode() ? mock.createComplaint(id, body) : request("POST", `${base(id)}/complaints`, body);
}
export function updateComplaint(id: string, complaintId: string, body: UpdateComplaintRequest): Promise<ComplaintDraft> {
  return isDemoMode() ? mock.updateComplaint(id, complaintId, body) : request("PATCH", `${base(id)}/complaints/${encodeURIComponent(complaintId)}`, body);
}

export function listSources(q?: string): Promise<KnowledgeSource[]> {
  if (isDemoMode()) return mock.listSources(q);
  const qs = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
  return request("GET", `/api/knowledge/sources${qs}`);
}

/**
 * Delete every incident and related record for the signed-in user.
 * Uses DELETE /api/account/data (route exists in the backend but has no entry in src/types/api.ts).
 */
export async function deleteAllData(): Promise<void> {
  if (isDemoMode()) {
    mock.clearAllDemoData();
    return;
  }
  await request("DELETE", "/api/account/data");
}

export function getProfile(): Promise<Profile> {
  return isDemoMode() ? mock.getProfile() : request("GET", "/api/profile");
}
export function updateProfile(body: UpdateProfileRequest): Promise<Profile> {
  return isDemoMode() ? mock.updateProfile(body) : request("PATCH", "/api/profile", body);
}

/**
 * Delete the account: all incidents, files, profile and the sign-in itself (DELETE /api/account).
 * The caller signs out locally afterwards.
 */
export async function deleteAccount(): Promise<void> {
  if (isDemoMode()) {
    await mock.deleteAccount();
    return;
  }
  const body: DeleteAccountRequest = { confirm: "DELETE" };
  await request("DELETE", "/api/account", body);
}
