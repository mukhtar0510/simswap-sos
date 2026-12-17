import type { OfficeProviderId } from "@/types/office";

/**
 * Company email domains that prove a staff member works for a network.
 * Staff sign in with a one-time code sent to an address on one of these domains, so only people
 * with a mailbox at the company can get in. The server re-checks the domain on every office request.
 *
 * CONFIRM THESE WITH EACH PROVIDER BEFORE LAUNCH. They are the best public guesses, not verified.
 * Add a subsidiary domain here rather than loosening the check.
 */
export const COMPANY_EMAIL_DOMAINS: Record<OfficeProviderId, readonly string[]> = {
  mtn: ["mtn.com", "mtnnigeria.net"],
  airtel: ["ng.airtel.com", "airtel.com"],
  glo: ["gloworld.com"],
  "9mobile": ["9mobile.com.ng"],
};

/** Demo-mode only: fictional domains so the flow can be tried without a real company mailbox. */
export function demoEmailDomain(providerId: OfficeProviderId): string {
  return `${providerId}.office`;
}

export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at < 0 ? "" : email.slice(at + 1).trim().toLowerCase();
}

/** True when `email` is on one of `domains` (exact domain match; subdomains are not accepted implicitly). */
export function isOnDomains(email: string, domains: readonly string[]): boolean {
  const d = emailDomain(email);
  return d !== "" && domains.some((x) => x.toLowerCase() === d);
}

/** Human list for hints: "@mtn.com or @mtnnigeria.net". */
export function domainHint(domains: readonly string[]): string {
  const list = domains.map((d) => `@${d}`);
  return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} or ${list[list.length - 1]}`;
}
