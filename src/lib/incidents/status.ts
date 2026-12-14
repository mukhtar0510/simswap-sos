import type { IncidentStatus } from "@/types/domain";

/**
 * Deterministic incident status machine. AI output never sets status directly;
 * route handlers call canTransition() before writing.
 */
export const STATUS_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  draft: ["submitted", "closed"],
  submitted: ["analyzing", "action_required", "closed"],
  analyzing: ["action_required", "in_progress", "awaiting_response", "failed_analysis"],
  failed_analysis: ["analyzing", "action_required", "closed"],
  action_required: ["analyzing", "in_progress", "awaiting_response", "resolved", "closed"],
  in_progress: ["analyzing", "awaiting_response", "action_required", "resolved", "closed"],
  awaiting_response: ["analyzing", "in_progress", "action_required", "resolved", "closed"],
  resolved: ["closed", "in_progress"],
  closed: ["in_progress"],
};

export function canTransition(from: IncidentStatus, to: IncidentStatus): boolean {
  return from === to || STATUS_TRANSITIONS[from].includes(to);
}
