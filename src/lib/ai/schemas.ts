import { z } from "zod";
import { CONFIDENCE, EVENT_TYPES, INCIDENT_TYPES, PRIORITIES } from "@/types/domain";

/** Bump a version when the corresponding schema or prompt changes in a way that affects stored data. */
export const EXTRACTION_SCHEMA_VERSION = "extraction.v1";
export const SUMMARY_SCHEMA_VERSION = "summary.v1";
export const RECOVERY_PLAN_SCHEMA_VERSION = "recovery_plan.v1";
export const COMPLAINT_SCHEMA_VERSION = "complaint.v1";

const text = (max: number) => z.string().trim().max(max);
const list = (max: number, itemMax = 400) => z.array(text(itemMax)).max(max);

export const FACT_FIELDS = [
  "provider_name",
  "reference_number",
  "event_date",
  "service_lost_time",
  "provider_contact_channel",
  "account_affected",
  "amount_involved",
  "other",
] as const;

// Models can emit nulls where we ask for optional values; accept null/absent and normalise.
export const extractionSchema = z.object({
  schema_version: z.string().optional(),
  summary: text(1200),
  incident_type_suggestion: z.enum(INCIDENT_TYPES).nullable().optional(),
  extracted_text: text(8000).nullable().optional(),
  facts: z
    .array(
      z.object({
        field: z.enum(FACT_FIELDS),
        value: text(500).min(1),
        confidence: z.enum(CONFIDENCE),
        needs_user_review: z.boolean().optional(),
      }),
    )
    .max(25),
  timeline_events: z
    .array(
      z.object({
        event_type: z.enum(EVENT_TYPES).optional(),
        description: text(500).min(1),
        event_at: z.string().nullable().optional(),
        confidence: z.enum(CONFIDENCE),
      }),
    )
    .max(25),
  unknowns: list(15),
  warnings: list(15),
});
export type ExtractionOutput = z.infer<typeof extractionSchema>;

export const summarySchema = z.object({
  schema_version: z.string().optional(),
  reported: list(12),
  evidence_available: list(12),
  uncertain: list(12),
  done: list(12),
  missing: list(12),
  warnings: list(12),
  incident_type_suggestion: z.enum(INCIDENT_TYPES).nullable().optional(),
});
export type SummaryOutput = z.infer<typeof summarySchema>;

export const recoveryPlanSchema = z.object({
  schema_version: z.string().optional(),
  actions: z
    .array(
      z.object({
        /** Key of a baseline template this action explains/reorders, or null for a source-backed addition. */
        template_key: z.string().nullable().optional(),
        title: text(160).min(1),
        why_it_matters: text(600),
        prepare: list(8, 200),
        priority: z.enum(PRIORITIES),
        /** Must be one of the supplied source ids, or null for general guidance. */
        source_id: z.string().nullable().optional(),
      }),
    )
    .max(15),
});
export type RecoveryPlanOutput = z.infer<typeof recoveryPlanSchema>;

export const complaintSchema = z.object({
  schema_version: z.string().optional(),
  subject: text(200).min(1),
  body: text(8000).min(1),
  missing_fields: list(15, 200),
  source_ids: z.array(z.string()).max(10),
});
export type ComplaintOutput = z.infer<typeof complaintSchema>;
