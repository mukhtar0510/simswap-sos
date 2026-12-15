import { z } from "zod";
import {
  ACTION_STATUSES,
  CONFIRMATION_STATES,
  DEPENDENCY_GROUPS,
  DEPENDENCY_STATUSES,
  EVENT_TYPES,
  INCIDENT_STATUSES,
  INCIDENT_TYPES,
  RECIPIENT_TYPES,
  REVIEW_STATUSES,
} from "@/types/domain";
import { SENSITIVE_BLOCK_MESSAGE, detectSensitive } from "./sensitive";

/** Free text that must not contain credentials. */
const safeText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !detectSensitive(v).blocking, { message: SENSITIVE_BLOCK_MESSAGE });

const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "must be an ISO 8601 date" });
const optionalShort = (max: number) => z.string().trim().max(max).nullable();
export const uuidParam = z.uuid();

export const createIncidentSchema = z.object({
  incident_type: z.enum(INCIDENT_TYPES),
  provider_name: optionalShort(120),
  occurred_at: isoDate.nullable(),
  occurred_at_uncertain: z.boolean(),
  user_description: safeText(8000),
  confirmation_state: z.enum(CONFIRMATION_STATES),
  has_number_access: z.boolean().nullable(),
  reference_number: safeText(120).nullable(),
});

export const updateIncidentSchema = z
  .object({
    incident_type: z.enum(INCIDENT_TYPES),
    status: z.enum(INCIDENT_STATUSES),
    confirmation_state: z.enum(CONFIRMATION_STATES),
    provider_name: optionalShort(120),
    occurred_at: isoDate.nullable(),
    user_description: safeText(8000),
    reference_number: safeText(120).nullable(),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "no fields to update" });

export const createEventSchema = z.object({
  event_type: z.enum(EVENT_TYPES),
  description: safeText(4000).min(1),
  event_at: isoDate.nullable(),
});

export const evidenceFormSchema = z.object({
  description: safeText(4000),
  event_at: isoDate.nullable(),
});

export const reviewFactSchema = z
  .object({
    review_state: z.enum(["accepted", "corrected", "rejected"]),
    corrected_value: safeText(1000).nullish(),
  })
  .refine((v) => v.review_state !== "corrected" || (v.corrected_value ?? "").length > 0, {
    message: "corrected_value is required when review_state is corrected",
    path: ["corrected_value"],
  });

export const updateActionSchema = z
  .object({ status: z.enum(ACTION_STATUSES), notes: safeText(4000).nullable() })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "no fields to update" });

export const createDependencySchema = z.object({
  service_name: safeText(120).min(1),
  group: z.enum(DEPENDENCY_GROUPS),
  notes: safeText(2000).nullish(),
});

export const updateDependencySchema = z
  .object({ status: z.enum(DEPENDENCY_STATUSES), notes: safeText(2000).nullable() })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "no fields to update" });

export const createComplaintSchema = z.object({ recipient_type: z.enum(RECIPIENT_TYPES) });

export const updateComplaintSchema = z
  .object({
    draft_content: safeText(20000),
    subject: safeText(300),
    review_status: z.enum(REVIEW_STATUSES),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "no fields to update" });

export const knowledgeQuerySchema = z.object({ q: z.string().trim().max(200).optional() });

export const updateProfileSchema = z
  .object({
    display_name: safeText(80)
      .nullable()
      .transform((v) => (v ? v : null)),
  })
  .strict();

export const deleteAccountSchema = z.object({ confirm: z.literal("DELETE") }).strict();
