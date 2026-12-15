import type { OfficeProviderId, OfficeRole } from "@/types/office";
import { findOfficeById, getProvider } from "./catalog";

/**
 * Demo-mode office session for the browser-only fallback (no Supabase keys).
 * Real staff sign-in uses Supabase Auth and the office backend.
 */
const KEY = "sos.office.session.v2";

export const OFFICE_DEMO_PASSWORD = "office-demo-2026";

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

export function getDemoSession(): DemoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<DemoSession>;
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
  } catch {
    return null;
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
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* storage may be blocked; the portal keeps the session in memory for this visit */
  }
  return session;
}

export function clearDemoSession(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
