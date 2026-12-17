import "server-only";
import type { OfficeProviderId } from "@/types/office";
import { COMPANY_EMAIL_DOMAINS, isOnDomains } from "@/lib/office/domains";

/**
 * Company domains accepted for a network, plus OFFICE_TEST_EMAIL_DOMAINS (comma-separated) for testing
 * with a non-company mailbox. Never set OFFICE_TEST_EMAIL_DOMAINS in production: it lets that domain
 * stand in for every network.
 */
export function allowedStaffDomains(providerId: OfficeProviderId): string[] {
  const extra = (process.env.OFFICE_TEST_EMAIL_DOMAINS ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
  return [...(COMPANY_EMAIL_DOMAINS[providerId] ?? []), ...extra];
}

export function isCompanyEmail(email: string | null | undefined, providerId: OfficeProviderId): boolean {
  return !!email && isOnDomains(email, allowedStaffDomains(providerId));
}
