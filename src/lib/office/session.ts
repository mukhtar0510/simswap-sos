import type { OfficeProviderId, OfficeRole } from "@/types/office";
import { findOfficeById, getProvider } from "./catalog";

/**
 * Demo-mode office session for the browser-only fallback (no Supabase keys).
 * Real staff sign-in uses Supabase Auth and the office backend.
 */
const KEY = "sos.office.session.v2";

/** Fallback when localStorage is blocked (private mode or privacy settings). */
let memorySession: DemoSession | null = null;

/** Demo mode only: the sign-in code "sent" to the demo company email. */
export const OFFICE_DEMO_CODE = "246810";

export interface DemoSession {
  provider_id: OfficeProviderId;
  office_id: string;
  email: string;
  signed_in_at: string;
}

export function demoAgentEmail(providerId: OfficeProviderId): string {
  return `ada.obi@${providerId}.office`;
}

export function demoSupervisorEmail(providerId: OfficeProviderId): string {
  return `tunde.bakare@${providerId}.office`;
}

export function demoRoleFromEmail(email: string): OfficeRole {
  const e = email.toLowerCase();
  // The demo team's own addresses (see demoSupervisorEmail) map to their roles.
  if (e.startsWith("tunde.bakare@")) return "supervisor";
  if (e.startsWith("ifeoma.nwosu@")) return "office_admin";
  if (/office[._-]?admin|admin/.test(e)) return "office_admin";
  if (/supervisor|manager/.test(e)) return "supervisor";
  return "agent";
}

export function demoNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "staff";
  return local
    .replace(/[._+-]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function validSession(value: unknown): DemoSession | null {
  const data = value as Partial<DemoSession> | null;
  if (!data || typeof data !== "object") return null;
  const provider = getProvider(data.provider_id);
  const selection = findOfficeById(data.office_id);
  const email = typeof data.email === "string" ? data.email.trim() : "";
  if (!provider || !selection || selection.provider.id !== provider.id || !/^\S+@\S+\.\S+$/.test(email)) return null;
  return {
    provider_id: provider.id,
    office_id: selection.branch.id,
    email,
    signed_in_at: typeof data.signed_in_at === "string" ? data.signed_in_at : new Date().toISOString(),
  };
}

export function getDemoSession(): DemoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return memorySession;
    const session = validSession(JSON.parse(raw));
    if (session) memorySession = session;
    return session ?? memorySession;
  } catch {
    return memorySession;
  }
}

export function setDemoSession(providerId: OfficeProviderId, officeId: string, email: string): DemoSession | null {
  const selection = findOfficeById(officeId);
  if (!selection || selection.provider.id !== providerId) return null;
  const session: DemoSession = {
    provider_id: providerId,
    office_id: selection.branch.id,
    email: email.trim().toLowerCase(),
    signed_in_at: new Date().toISOString(),
  };
  memorySession = session;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* storage blocked: the in-memory session lasts for this visit */
  }
  return session;
}

export function clearDemoSession(): void {
  memorySession = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/**
 * The office demo can be opened on purpose from /office/demo, even when Supabase is configured.
 * The flag lives in sessionStorage, so it ends with the tab. While it is set, every office call
 * goes to the browser-only demo backend and nothing reaches the server.
 */
const DEMO_FLAG_KEY = "sos.office.demo.active";
let memoryDemoFlag = false;

export function isOfficeDemoFlagSet(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(DEMO_FLAG_KEY) === "1" || memoryDemoFlag;
  } catch {
    return memoryDemoFlag;
  }
}

export function setOfficeDemoFlag(on: boolean): void {
  memoryDemoFlag = on;
  try {
    if (on) window.sessionStorage.setItem(DEMO_FLAG_KEY, "1");
    else window.sessionStorage.removeItem(DEMO_FLAG_KEY);
  } catch {
    /* storage blocked: the in-memory flag lasts for this visit */
  }
}
