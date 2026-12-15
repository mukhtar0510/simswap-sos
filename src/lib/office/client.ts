import type { ApiErrorCode } from "@/types/api";
import type {
  AssignOfficeCaseRequest,
  CreateOfficeCaseRequest,
  CreateOfficeMessageRequest,
  CreateOfficeNoteRequest,
  OfficeCase,
  OfficeCaseDetail,
  OfficeMe,
  OfficeStaffMember,
  RecordOfficeVerificationRequest,
  UpdateOfficeCaseRequest,
} from "@/types/office";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { findOfficeById, getProvider } from "./catalog";
import * as demo from "./demo";
import { OfficeApiError } from "./errors";

function demoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" || !isSupabaseConfigured();
}

async function requestClean<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new OfficeApiError("internal_error", "Could not reach the server. Check your connection.", 0);
  }
  const text = await res.text();
  let json: { data?: T; error?: { code: ApiErrorCode; message: string } } | null = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return parseResult<T>(res.status, json);
}

function parseResult<T>(status: number, json: { data?: T; error?: { code: ApiErrorCode; message: string } } | null): T {
  if (json && json.error) {
    throw new OfficeApiError(json.error.code, json.error.message, status);
  }
  if (status < 200 || status >= 300 || !json || !("data" in json)) {
    throw new OfficeApiError(
      status === 401 ? "unauthorized" : status === 403 ? "forbidden" : status === 404 ? "not_found" : "internal_error",
      status === 401
        ? "Your session has ended. Sign in again."
        : status === 403
          ? "You do not have access to that office resource."
          : "The request failed. Try again.",
      status,
    );
  }
  return json.data as T;
}

const req = requestClean;

export async function getOfficeMe(): Promise<OfficeMe | null> {
  if (demoMode()) return demo.demoGetMe();
  return req<OfficeMe>("GET", "/api/office/me");
}

export async function signInOffice(
  providerId: string,
  officeId: string,
  email: string,
  password: string,
): Promise<OfficeMe> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
    throw new OfficeApiError("validation_error", "Enter a valid staff email address.", 400);
  }
  if (password.length < 6) {
    throw new OfficeApiError("validation_error", "Password must be at least 6 characters.", 400);
  }
  if (demoMode()) {
    return demo.demoSignIn(providerId, officeId, cleanEmail);
  }
  const selection = findOfficeById(officeId);
  if (!selection || selection.provider.id !== providerId) {
    throw new OfficeApiError("validation_error", "Choose a valid network office.", 400);
  }
  const supabase = createClient();
  const { error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
  if (authError) {
    throw new OfficeApiError("unauthorized", "We could not sign you in. Check your email and password.", 401);
  }
  let me: OfficeMe;
  try {
    me = await req<OfficeMe>("GET", "/api/office/me");
  } catch (e) {
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      /* ignore */
    }
    throw e;
  }
  if (me.office.provider_id !== providerId) {
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      /* ignore */
    }
    const name = getProvider(me.office.provider_id)?.name ?? me.office.provider_name;
    throw new OfficeApiError(
      "forbidden",
      `This account belongs to ${name}. Choose that network office and sign in again.`,
      403,
    );
  }
  return me;
}

export async function signOutOffice(): Promise<void> {
  if (demoMode()) {
    demo.demoSignOut();
    return;
  }
  try {
    await createClient().auth.signOut({ scope: "local" });
  } catch {
    /* the UI still returns to the login page */
  }
}

export async function listOfficeStaff(): Promise<OfficeStaffMember[]> {
  if (demoMode()) return demo.demoListStaff();
  return req<OfficeStaffMember[]>("GET", "/api/office/staff");
}

export async function listOfficeCases(): Promise<OfficeCase[]> {
  if (demoMode()) return demo.demoListCases();
  return req<OfficeCase[]>("GET", "/api/office/cases");
}

export async function getOfficeCase(id: string): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoGetCase(id);
  return req<OfficeCaseDetail>("GET", `/api/office/cases/${encodeURIComponent(id)}`);
}

export async function createOfficeCase(body: CreateOfficeCaseRequest): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoCreateCase(body);
  return req<OfficeCaseDetail>("POST", "/api/office/cases", body);
}

export async function updateOfficeCase(id: string, body: UpdateOfficeCaseRequest): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoUpdateCase(id, body);
  return req<OfficeCaseDetail>("PATCH", `/api/office/cases/${encodeURIComponent(id)}`, body);
}

export async function assignOfficeCase(id: string, body: AssignOfficeCaseRequest): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoAssignCase(id, body);
  return req<OfficeCaseDetail>("POST", `/api/office/cases/${encodeURIComponent(id)}/assign`, body);
}

export async function addOfficeMessage(id: string, body: CreateOfficeMessageRequest): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoAddMessage(id, body);
  return req<OfficeCaseDetail>("POST", `/api/office/cases/${encodeURIComponent(id)}/messages`, body);
}

export async function addOfficeNote(id: string, body: CreateOfficeNoteRequest): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoAddNote(id, body);
  return req<OfficeCaseDetail>("POST", `/api/office/cases/${encodeURIComponent(id)}/notes`, body);
}

export async function recordOfficeVerification(
  id: string,
  body: RecordOfficeVerificationRequest,
): Promise<OfficeCaseDetail> {
  if (demoMode()) return demo.demoRecordVerification(id, body);
  return req<OfficeCaseDetail>("POST", `/api/office/cases/${encodeURIComponent(id)}/verification`, body);
}

export function resetOfficeDemo(): void {
  demo.demoReset();
}
