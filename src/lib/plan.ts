import type { IncidentDetail, Priority, RecoveryAction } from "@/types/domain";

export const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

/** Urgent first, then by sort_order. Completed actions sink to the end. */
export function sortActions(actions: RecoveryAction[]): RecoveryAction[] {
  return [...actions].sort((a, b) => {
    const ac = a.status === "completed" ? 1 : 0;
    const bc = b.status === "completed" ? 1 : 0;
    if (ac !== bc) return ac - bc;
    if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority])
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    return a.sort_order - b.sort_order;
  });
}

export function nextAction(actions: RecoveryAction[]): RecoveryAction | null {
  return sortActions(actions).find((a) => a.status !== "completed") ?? null;
}

/** What is still missing from a case. Plain statements, no judgement. */
export function computeGaps(d: IncidentDetail): string[] {
  const gaps: string[] = [];
  const pending = d.facts.filter((f) => f.review_state === "pending").length;
  if (d.evidence.length === 0) gaps.push("No evidence added yet. A screenshot, message or note helps.");
  if (d.incident.confirmation_state === "unconfirmed") gaps.push("No provider confirmation recorded.");
  if (!d.incident.reference_number && !d.facts.some((f) => f.field === "reference_number" && f.review_state !== "rejected"))
    gaps.push("No provider reference number recorded.");
  if (!d.timeline.some((e) => e.event_type === "provider_contacted"))
    gaps.push("No record yet that you contacted your provider.");
  if (pending > 0) gaps.push(`${pending} extracted detail${pending === 1 ? "" : "s"} waiting for your review.`);
  if (d.dependencies.length === 0) gaps.push("Identity map is empty. List services that use this number.");
  if (d.actions.length === 0) gaps.push("Recovery checklist not generated yet.");
  return gaps;
}
