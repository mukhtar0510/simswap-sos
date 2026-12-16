import "server-only";
import { GoogleGenAI, type Part } from "@google/genai";
import { z } from "zod";
import { AI_TIMEOUT_MS, getGeminiApiKey, getGeminiModel } from "./config";
import { AiError } from "./errors";
import { COMPLAINT_SYSTEM_PROMPT } from "./prompts/complaint";
import { EXTRACTION_SYSTEM_PROMPT } from "./prompts/extraction";
import { RECOVERY_SYSTEM_PROMPT } from "./prompts/recovery";
import { SUMMARY_SYSTEM_PROMPT } from "./prompts/summary";
import {
  COMPLAINT_SCHEMA_VERSION,
  EXTRACTION_SCHEMA_VERSION,
  RECOVERY_PLAN_SCHEMA_VERSION,
  SUMMARY_SCHEMA_VERSION,
  complaintSchema,
  extractionSchema,
  recoveryPlanSchema,
  summarySchema,
} from "./schemas";
import type { AiProvider, ComplaintInput, ExtractionInput, RecoveryPlanInput, SummaryInput } from "./types";

function wrapUntrusted(label: string, value: unknown): string {
  // Neutralise any closing tag the data might contain so it cannot break out of the block.
  const body = (typeof value === "string" ? value : JSON.stringify(value, null, 2)).replace(/<\/?untrusted_data/gi, "[tag]");
  return `<untrusted_data label="${label}">\n${body}\n</untrusted_data>`;
}

function errorStatus(err: unknown): number | undefined {
  const e = err as { status?: unknown; code?: unknown };
  return typeof e?.status === "number" ? e.status : typeof e?.code === "number" ? e.code : undefined;
}

function normalise(err: unknown, aborted: boolean): AiError {
  if (err instanceof AiError) return err;
  if (aborted) return new AiError("ai_timeout");
  const status = errorStatus(err);
  if (status === 429) return new AiError("rate_limited");
  if (status === 408 || status === 504) return new AiError("ai_timeout");
  const name = (err as { name?: string })?.name;
  if (name === "AbortError") return new AiError("ai_timeout");
  return new AiError("ai_unavailable");
}

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  client ??= new GoogleGenAI({
    apiKey: getGeminiApiKey(),
    httpOptions: { retryOptions: { attempts: 2, httpStatusCodes: [503] } },
  });
  return client;
}

function jsonSchemaFor(schema: z.ZodType): unknown {
  const js = z.toJSONSchema(schema, {
    target: "draft-7",
    override: ({ jsonSchema }) => {
      const limit = jsonSchema.maxItems;
      if (limit === undefined) return;

      // Array limits can make Gemini's constrained decoding schema too complex.
      // Keep the limit as a generation hint and enforce it during Zod validation.
      delete jsonSchema.maxItems;
      jsonSchema.description = [jsonSchema.description, `Return at most ${limit} items.`].filter(Boolean).join(" ");
    },
  });
  delete js.$schema;
  return js;
}

async function generateJson<S extends z.ZodType>(
  schema: S,
  system: string,
  parts: Part[],
  version: string,
): Promise<z.infer<S>> {
  const model = getGeminiModel();
  const responseJsonSchema = jsonSchemaFor(schema);
  let lastIssue = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    let aborted = false;
    const timer = setTimeout(() => {
      aborted = true;
      controller.abort();
    }, AI_TIMEOUT_MS);
    try {
      const contents: Part[] =
        attempt === 0
          ? parts
          : [...parts, { text: `Your previous answer was not valid JSON for the schema (${lastIssue}). Return ONLY a valid JSON object for schema ${version}.` }];
      const res = await getClient().models.generateContent({
        model,
        contents: [{ role: "user", parts: contents }],
        config: {
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema,
          temperature: 0.2,
          abortSignal: controller.signal,
        },
      });
      const raw = res.text;
      if (!raw) {
        lastIssue = "empty response";
        continue;
      }
      let json: unknown;
      try {
        json = JSON.parse(raw);
      } catch {
        lastIssue = "not parseable JSON";
        continue;
      }
      const parsed = schema.safeParse(json);
      if (parsed.success) return parsed.data;
      lastIssue = parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (err) {
      throw normalise(err, aborted);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new AiError("ai_invalid_output", lastIssue);
}

const INLINE_MIME = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);

export function createGeminiProvider(): AiProvider {
  return {
    id: "gemini",
    get model() {
      return getGeminiModel();
    },

    async extractEvidence(input: ExtractionInput) {
      const parts: Part[] = [
        { text: wrapUntrusted("incident_context", input.incident) },
        { text: wrapUntrusted("evidence_description", input.description) },
      ];
      if (input.bytes && input.mimeType && INLINE_MIME.has(input.mimeType)) {
        parts.push({ inlineData: { mimeType: input.mimeType, data: Buffer.from(input.bytes).toString("base64") } });
      } else if (input.text) {
        parts.push({ text: wrapUntrusted("evidence_text", input.text) });
      }
      parts.push({ text: "Extract from the evidence above following the rules." });
      return generateJson(extractionSchema, EXTRACTION_SYSTEM_PROMPT, parts, EXTRACTION_SCHEMA_VERSION);
    },

    async summarizeIncident(input: SummaryInput) {
      return generateJson(
        summarySchema,
        SUMMARY_SYSTEM_PROMPT,
        [{ text: wrapUntrusted("incident_record", input) }, { text: "Summarise following the rules." }],
        SUMMARY_SCHEMA_VERSION,
      );
    },

    async generateRecoveryPlan(input: RecoveryPlanInput) {
      const { templates, passages, ...rest } = input;
      return generateJson(
        recoveryPlanSchema,
        RECOVERY_SYSTEM_PROMPT,
        [
          { text: wrapUntrusted("incident_record", rest) },
          { text: wrapUntrusted("baseline_templates", templates) },
          { text: wrapUntrusted("source_passages", passages.length ? passages : "NONE SUPPLIED") },
          { text: "Produce the checklist following the rules." },
        ],
        RECOVERY_PLAN_SCHEMA_VERSION,
      );
    },

    async draftComplaint(input: ComplaintInput) {
      const { passages, ...rest } = input;
      return generateJson(
        complaintSchema,
        COMPLAINT_SYSTEM_PROMPT,
        [
          { text: wrapUntrusted("incident_record", rest) },
          { text: wrapUntrusted("source_passages", passages.length ? passages : "NONE SUPPLIED") },
          { text: "Draft the complaint following the rules." },
        ],
        COMPLAINT_SCHEMA_VERSION,
      );
    },
  };
}
