import { getBranch, getProvider, type OfficeProvider, type ProviderId } from "./catalog";

/**
 * Prototype office session stored in this browser only.
 * It is not real authentication and never unlocks real customer data.
 */
const KEY = "sos.office.session.v1";

export type OfficeRole = "Agent" | "Supervisor";

export interface OfficeSession {
  providerId: ProviderId;
  providerName: string;
  officeId: string;
  officeName: string;
  officeCity: string;
  staffName: string;
  staffEmail: string;
  role: OfficeRole;
  signedInAt: string;
}

export const DEMO_PASSWORD = "sos-office-demo";

export function demoStaffEmail(providerId: ProviderId): string {
  return `agent@${providerId}.office`;
}

/** Turns "supervisor.ada" into "Supervisor Ada". */
function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "staff";
  return local
    .replace(/[._-]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function createOfficeSession(provider: OfficeProvider, branchId: string, email: string): OfficeSession | null {
  const branch = getBranch(provider, branchId) ?? provider.branches[0];
  if (!branch) return null;
  const cleanEmail = email.trim().toLowerCase();
  const role: OfficeRole = /supervisor|manager/.test(cleanEmail) ? "Supervisor" : "Agent";
  return {
    providerId: provider.id,
    providerName: provider.name,
    officeId: branch.id,
    officeName: branch.name,
    officeCity: branch.city,
    staffName: nameFromEmail(cleanEmail) || "Office staff",
    staffEmail: cleanEmail,
    role,
    signedInAt: new Date().toISOString(),
  };
}

export function getOfficeSession(): OfficeSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<OfficeSession>;
    const provider = getProvider(data.providerId);
    const branch = provider ? getBranch(provider, data.officeId) : null;
    if (!provider || !branch || !data.staffEmail) return null;
    return {
      providerId: provider.id,
      providerName: provider.name,
      officeId: branch.id,
      officeName: branch.name,
      officeCity: branch.city,
      staffName: data.staffName || "Office staff",
      staffEmail: data.staffEmail,
      role: data.role === "Supervisor" ? "Supervisor" : "Agent",
      signedInAt: data.signedInAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function setOfficeSession(session: OfficeSession): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* storage may be blocked; the portal still opens for this visit */
  }
}

export function clearOfficeSession(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
