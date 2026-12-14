import "server-only";
import type { ExtractionOutput } from "./schemas";
import type { AiProvider, ComplaintInput, ExtractionInput, RecoveryPlanInput, SummaryInput } from "./types";

/**
 * Deterministic stand-in used when GEMINI_API_KEY / GEMINI_MODEL are absent.
 * Same interface and same (already schema-shaped) outputs, no network, no randomness.
 */
const PROVIDERS = ["MTN", "Airtel", "Glo", "9mobile"];

function extractFromText(text: string): ExtractionOutput["facts"] {
  const facts: ExtractionOutput["facts"] = [];
  const lower = text.toLowerCase();
  const provider = PROVIDERS.find((p) => lower.includes(p.toLowerCase()));
  if (provider) facts.push({ field: "provider_name", value: provider, confidence: "medium", needs_user_review: true });
  const ref = text.match(/\b(?:ref(?:erence)?|ticket|case)\s*(?:no\.?|number|#|:)?\s*([A-Z0-9-]{5,20})\b/i);
  if (ref && /\d/.test(ref[1])) facts.push({ field: "reference_number", value: ref[1], confidence: "medium", needs_user_review: true });
  const date = text.match(/\b(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  if (date) facts.push({ field: "event_date", value: date[0], confidence: "medium", needs_user_review: true });
  return facts;
}

export function createMockProvider(): AiProvider {
  return {
    id: "mock",
    model: "mock-deterministic-v1",

    async extractEvidence(input: ExtractionInput): Promise<ExtractionOutput> {
      const text = input.text ?? input.description ?? "";
      const facts = extractFromText(`${input.description}\n${text}`);
      const date = facts.find((f) => f.field === "event_date");
      const iso = date && !Number.isNaN(Date.parse(date.value)) ? new Date(date.value).toISOString() : null;
      return {
        summary: input.bytes
          ? "Mock mode: image/PDF content was not analysed. Add the details by hand."
          : "Mock mode: simple pattern matching was used. Review every value.",
        incident_type_suggestion: null,
        extracted_text: null,
        facts,
        timeline_events: text.trim()
          ? [{ event_type: "other", description: `Evidence added: ${text.trim().slice(0, 140)}`, event_at: iso, confidence: "low" }]
          : [],
        unknowns: ["Mock AI is active: nothing was read from images or PDFs."],
        warnings: ["Demo output from the mock AI provider. Review all values."],
      };
    },

    async summarizeIncident(input: SummaryInput) {
      const i = input.incident;
      return {
        reported: [
          `The user reports: ${i.user_description.slice(0, 200) || "no description provided"}`,
          i.provider_name ? `Provider named by the user: ${i.provider_name}` : "No provider named.",
        ],
        evidence_available: input.evidence.map((e) => e.file_name ?? e.description.slice(0, 80)).slice(0, 10),
        uncertain: [
          i.occurred_at ? "Exact timing is as reported by the user and unverified." : "When the problem started is unknown.",
          ...input.facts.filter((f) => f.review_state === "pending").slice(0, 5).map((f) => `Unreviewed: ${f.field} = ${f.value}`),
        ],
        done: input.completed_actions.slice(0, 10),
        missing: [
          ...(i.reference_number ? [] : ["No provider complaint reference recorded yet."]),
          ...(input.evidence.length ? [] : ["No evidence added yet."]),
        ],
        warnings: ["This is a suggested summary, not confirmation from your network provider.", "Mock AI provider is active."],
        incident_type_suggestion: null,
      };
    },

    async generateRecoveryPlan(input: RecoveryPlanInput) {
      return {
        actions: input.templates.map((t) => ({
          template_key: t.key,
          title: t.title,
          why_it_matters: t.why_it_matters,
          prepare: t.prepare,
          priority: (["urgent", "high", "normal", "low"].includes(t.priority) ? t.priority : "normal") as "urgent" | "high" | "normal" | "low",
          source_id: null,
        })),
      };
    },

    async draftComplaint(input: ComplaintInput) {
      const i = input.incident;
      const facts = input.facts.filter((f) => f.review_state !== "rejected");
      const val = (field: string) => {
        const f = facts.find((x) => x.field === field);
        return f ? (f.corrected_value ?? f.value) : null;
      };
      const provider = i.provider_name ?? val("provider_name");
      const ref = i.reference_number ?? val("reference_number");
      const missing: string[] = ["Your full name", "The phone number concerned"];
      if (!provider) missing.push("Mobile provider name");
      if (!i.occurred_at) missing.push("Date and time service was lost");
      if (!ref) missing.push("Provider complaint reference");
      const body = [
        "To whom it may concern,",
        "",
        `I am writing to report a situation with my mobile line [MISSING: your phone number]${provider ? ` with ${provider}` : ""}.`,
        i.user_description ? `What I experienced: ${i.user_description}` : "[MISSING: describe what happened]",
        i.occurred_at ? `This began around ${i.occurred_at}.` : "This began on [MISSING: date and time].",
        ref ? `Reference number I was given: ${ref}.` : "I do not yet have a complaint reference number.",
        "",
        "I believe this may involve an unauthorized SIM replacement, but I have not received confirmation. Please investigate and tell me what happened and the next steps.",
        "",
        "Regards,",
        "[MISSING: your full name]",
      ].join("\n");
      return {
        subject: "Request to investigate loss of service on my mobile line",
        body,
        missing_fields: missing,
        source_ids: [],
      };
    },
  };
}
