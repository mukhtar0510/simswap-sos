import type { ApiErrorCode } from "@/types/api";
import type {
  AssignOfficeCaseRequest,
  CreateOfficeCaseRequest,
  CreateOfficeMessageRequest,
  CreateOfficeNoteRequest,
  OfficeCase,
  OfficeCaseDetail,
  OfficeMe,
  OfficeRole,
  OfficeStaffMember,
  RecordOfficeVerificationRequest,
  UpdateOfficeCaseRequest,
} from "@/types/office";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { getProvider, type ProviderId } from "./catalog";
import { demoEmailDomain, isOnDomains } from "./domains";
import {
  OFFICE_DEMO_CODE,
  demoAgentEmail,
  demoSupervisorEmail,
  isOfficeDemoFlagSet,
  setOfficeDemoFlag,
} from "./session";
import * as demo from "./demo";
import { OfficeApiError } from "./errors";

function envDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" || !isSupabaseConfigured();
}

function demoMode(): boolean {
  return envDemoMode() || isOfficeDemoFlagSet();
}

/** True when the office portal is running on fictional browser-only data. Browser only. */
export function isOfficeDemo(): boolean {
  return demoMode();
}

/** True when this tab opened the demo desk from /office/demo (not the no-backend demo mode). */
export function isOfficeDemoTab(): boolean {
  return !envDemoMode() && isOfficeDemoFlagSet();
}

/** Ends a demo opened from /office/demo so the staff sign-in page uses real sign-in again. */
export function leaveOfficeDemo(): void {
  if (!isOfficeDemoFlagSet()) return;
  demo.demoSignOut();
  setOfficeDemoFlag(false);
}

/**
 * Opens the demo desk for a network as an agent or a supervisor, on fictional data in this
 * browser. Works whether or not Supabase is configured; nothing is sent to the server.
 */
export function startOfficeDemo(providerId: ProviderId, role: Extract<OfficeRole, "agent" | "supervisor">): OfficeMe {
  const provider = getProvider(providerId);
  const branch = provider?.branches[0];
  if (!provider || !branch) throw new OfficeApiError("validation_error", "Choose a network for the demo.", 400);
  setOfficeDemoFlag(true);
  const email = role === "supervisor" ? demoSupervisorEmail(provider.id) : demoAgentEmail(provider.id);
  return demo.demoSignIn(provider.id, branch.id, email);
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

async function signOutLocal(): Promise<void> {
  try {
    await createClient().auth.signOut({ scope: "local" });
  } catch {
    /* ignore */
  }
}

/** Step 1: email a 6-digit sign-in code to the staff member's company address (checked server-side). */
export async function requestOfficeSignInCode(providerId: ProviderId, email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
    throw new OfficeApiError("validation_error", "Enter your company email address.", 400);
  }
  if (demoMode()) {
    if (!isOnDomains(cleanEmail, [demoEmailDomain(providerId)])) {
      throw new OfficeApiError(
        "validation_error",
        `In demo mode, use a demo company address ending in @${demoEmailDomain(providerId)}.`,
        400,
      );
    }
    return;
  }
  await req<{ sent: true }>("POST", "/api/office/sign-in-code", { provider_id: providerId, email: cleanEmail });
}

/**
 * Step 2: verify the emailed code (this signs the browser in), then confirm the account is active
 * staff of the chosen network. Signs out again when it is not, so a shared office computer starts clean.
 */
export async function verifyOfficeSignInCode(
  providerId: ProviderId,
  officeId: string,
  email: string,
  code: string,
): Promise<OfficeMe> {
  const cleanEmail = email.trim().toLowerCase();
  const token = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(token)) {
    throw new OfficeApiError("validation_error", "Enter the 6-digit code from the email.", 400);
  }
  if (demoMode()) {
    if (token !== OFFICE_DEMO_CODE) {
      throw new OfficeApiError("validation_error", `That code is not right. In demo mode the code is ${OFFICE_DEMO_CODE}.`, 400);
    }
    return demo.demoSignIn(providerId, officeId, cleanEmail);
  }
  const supabase = createClient();
  const { error: otpError } = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: "email" });
  if (otpError) {
    throw new OfficeApiError(
      "unauthorized",
      "That code is wrong or has expired. Check the latest email, or request a new code.",
      401,
    );
  }
  let me: OfficeMe;
  try {
    me = await req<OfficeMe>("GET", "/api/office/me");
  } catch (e) {
    await signOutLocal();
    if (e instanceof OfficeApiError && e.status === 403) {
      throw new OfficeApiError(
        "forbidden",
        "This email is not set up for office desk access. Ask your office admin to add you.",
        403,
      );
    }
    throw e;
  }
  if (me.office.provider_id !== providerId) {
    await signOutLocal();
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
    setOfficeDemoFlag(false);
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
