import { z } from "zod";
import { INCIDENT_TYPES } from "@/types/domain";
import {
  OFFICE_CASE_PRIORITIES,
  OFFICE_MESSAGE_CHANNELS,
  OFFICE_MESSAGE_DIRECTIONS,
  OFFICE_VERIFICATION_CHOICES,
} from "@/types/office";
import { SENSITIVE_BLOCK_MESSAGE, detectSensitive } from "./sensitive";

const safeText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !detectSensitive(v).blocking, { message: SENSITIVE_BLOCK_MESSAGE });

const emailField = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || /^\S+@\S+\.\S+$/.test(v), { message: "Enter a valid email address." })
  .transform((v) => (v === "" ? null : v.toLowerCase()))
  .nullable();

const phoneField = z
  .string()
  .trim()
  .min(7)
  .max(24)
  .regex(/^[+\d][\d\s()-]{6,23}$/, "Enter a valid phone number.");

export const createOfficeCaseSchema = z
  .object({
    customer_name: safeText(120).min(2, "Enter the customer name."),
    customer_phone: phoneField,
    customer_email: emailField.optional().default(null),
    incident_type: z.enum(INCIDENT_TYPES),
    priority: z.enum(OFFICE_CASE_PRIORITIES).default("normal"),
    summary: safeText(4000).min(5, "Add a short description of the report."),
    evidence_summary: safeText(1000)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
  })
  .strict();

export const updateOfficeCaseSchema = z
  .object({
    status: z.enum(["open", "waiting_customer", "closed"]).optional(),
    priority: z.enum(OFFICE_CASE_PRIORITIES).optional(),
  })
  .strict()
  .refine((v) => v.status !== undefined || v.priority !== undefined, { message: "no fields to update" });

export const assignOfficeCaseSchema = z.object({ assignee_id: z.uuid().nullable() }).strict();

export const createOfficeMessageSchema = z
  .object({
    direction: z.enum(OFFICE_MESSAGE_DIRECTIONS),
    channel: z.enum(OFFICE_MESSAGE_CHANNELS),
    subject: safeText(200)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    body: safeText(4000).min(1, "Write the message."),
    await_reply: z.boolean().default(false),
  })
  .strict()
  .refine((v) => v.direction === "outbound" || !v.await_reply, {
    message: "await_reply only applies to outbound messages",
    path: ["await_reply"],
  });

export const createOfficeNoteSchema = z.object({ body: safeText(4000).min(1, "Write a note.") }).strict();

export const recordOfficeVerificationSchema = z
  .object({
    decision: z.enum(OFFICE_VERIFICATION_CHOICES),
    checked_nin: z.boolean(),
    checked_biometrics: z.boolean(),
    checked_form: z.boolean(),
    checked_proxy: z.boolean(),
    note: safeText(2000)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
  })
  .strict();
