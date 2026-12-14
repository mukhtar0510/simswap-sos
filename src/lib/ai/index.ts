import "server-only";
import { redactSensitive } from "@/lib/validation/sensitive";
import { isAiConfigured } from "./config";
import { createGeminiProvider } from "./gemini";
import { createMockProvider } from "./mock";
import type {
  AiProvider,
  ComplaintInput,
  ExtractionInput,
  IncidentContext,
  RecoveryPlanInput,
  SummaryInput,
} from "./types";

export { AiError } from "./errors";
export type * from "./types";
export { isAiConfigured } from "./config";

let gemini: AiProvider | null = null;
let mock: AiProvider | null = null;

function provider(): AiProvider {
  if (isAiConfigured()) return (gemini ??= createGeminiProvider());
  return (mock ??= createMockProvider());
}

/** Identifier stored with generated summaries (e.g. the Gemini model name or "mock-deterministic-v1"). */
export function aiModelId(): string {
  return provider().model;
}

const r = (s: string) => redactSensitive(s).text;

function cleanIncident(i: IncidentContext): IncidentContext {
  return { ...i, user_description: r(i.user_description), reference_number: i.reference_number ? r(i.reference_number) : null };
}

/** Public entry points. Everything sent to a provider is redacted for credentials/card/BVN first. */
export function extractEvidence(input: ExtractionInput) {
  return provider().extractEvidence({
    ...input,
    description: r(input.description),
    text: input.text ? r(input.text) : null,
    incident: cleanIncident(input.incident),
  });
}

export function summarizeIncident(input: SummaryInput) {
  return provider().summarizeIncident({
    ...input,
    incident: cleanIncident(input.incident),
    facts: input.facts.map((f) => ({ ...f, value: r(f.value), corrected_value: f.corrected_value ? r(f.corrected_value) : null })),
    timeline: input.timeline.map((t) => ({ ...t, description: r(t.description) })),
    evidence: input.evidence.map((e) => ({ ...e, description: r(e.description) })),
  });
}

export function generateRecoveryPlan(input: RecoveryPlanInput) {
  return provider().generateRecoveryPlan({
    ...input,
    incident: cleanIncident(input.incident),
    facts: input.facts.map((f) => ({ ...f, value: r(f.value), corrected_value: f.corrected_value ? r(f.corrected_value) : null })),
  });
}

export function draftComplaint(input: ComplaintInput) {
  return provider().draftComplaint({
    ...input,
    incident: cleanIncident(input.incident),
    facts: input.facts.map((f) => ({ ...f, value: r(f.value), corrected_value: f.corrected_value ? r(f.corrected_value) : null })),
    timeline: input.timeline.map((t) => ({ ...t, description: r(t.description) })),
  });
}
