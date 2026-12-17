import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type {
  OfficeAuditEvent,
  OfficeCase,
  OfficeCaseDetail,
  OfficeCaseMessage,
  OfficeCaseNote,
  OfficeInfo,
  OfficeMe,
  OfficeStaffMember,
} from "@/types/office";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { demoDecision } from "./demo";
import { serviceDb } from "./db";
import { isCompanyEmail } from "./office-domains";
import { parseId } from "./incidents";
import { ApiHttpError } from "./respond";

export interface OfficeContext {
  user: User;
  staff: OfficeStaffMember;
  office: OfficeInfo;
  db: SupabaseClient;
}

export type OfficeCaseRow = Omit<
  OfficeCase,
  "assignee_name" | "verified_by_name" | "created_by_name" | "messages_count" | "notes_count"
>;

export const OFFICE_COLS = {
  office: "id,provider_id,provider_name,branch_name,city,logo_path",
  staff: "id,office_id,full_name,email,role,active",
  case: [
    "id",
    "case_ref",
    "office_id",
    "customer_name",
    "customer_phone",
    "customer_email",
    "incident_type",
    "priority",
    "status",
    "summary",
    "evidence_summary",
    "assignee_id",
    "verification_decision",
    "verification_checked_nin",
    "verification_checked_biometrics",
    "verification_checked_form",
    "verification_checked_proxy",
    "verification_note",
    "verified_by",
    "verified_at",
    "customer_confirmation_state",
    "created_by",
    "resolved_at",
    "closed_at",
    "created_at",
    "updated_at",
  ].join(","),
  message: "id,case_id,direction,channel,subject,body,author_staff_id,author_name,created_at",
  note: "id,case_id,body,author_staff_id,author_name,created_at",
  event: "id,case_id,office_id,actor_staff_id,actor_name,actor_role,action,summary,metadata,created_at",
} as const;

/**
 * Resolves the signed-in auth user to an active office staff row and office.
 * Throws 401 when not signed in, 403 when the auth user is not active office staff,
 * and 503 when the office backend is not configured.
 */
export async function requireOfficeStaff(): Promise<OfficeContext> {
  if (demoDecision() === "blocked") {
    throw new ApiHttpError("internal_error", "The backend is not configured.", 503);
  }
  if (!isSupabaseConfigured()) {
    throw new ApiHttpError("internal_error", "The office backend is not configured.", 503);
  }
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) {
    throw new ApiHttpError("unauthorized", "Sign in to the office portal to continue.");
  }
  const db = serviceDb();
  const { data: staffData, error: staffError } = await db
    .from("office_staff")
    .select(OFFICE_COLS.staff)
    .eq("user_id", auth.user.id)
    .eq("active", true)
    .maybeSingle();
  if (staffError) throw staffError;
  if (!staffData) throw new ApiHttpError("forbidden", "This account is not active office staff.");
  const staffRow = staffData as unknown as OfficeStaffMember;
  const staff: OfficeStaffMember = { ...staffRow, email: auth.user.email ?? staffRow.email };

  const { data: officeData, error: officeError } = await db
    .from("telecom_offices")
    .select(OFFICE_COLS.office)
    .eq("id", staff.office_id)
    .eq("active", true)
    .maybeSingle();
  if (officeError) throw officeError;
  if (!officeData) throw new ApiHttpError("forbidden", "This office is not active.");
  const office = officeData as unknown as OfficeInfo;

  // Proof of employment: the signed-in address must be a confirmed company email of this office's network.
  // Checked on every request, so a staff row cannot be used from a personal or other-company account.
  if (!auth.user.email_confirmed_at || !isCompanyEmail(auth.user.email, office.provider_id)) {
    throw new ApiHttpError("forbidden", "Office access needs a confirmed company email address for this network.");
  }

  return { user: auth.user, staff, office, db };
}

export function officeMe(ctx: OfficeContext): OfficeMe {
  return { staff: ctx.staff, office: ctx.office };
}

export async function getOfficeStaffDirectory(db: SupabaseClient, officeId: string): Promise<OfficeStaffMember[]> {
  const { data, error } = await db
    .from("office_staff")
    .select(OFFICE_COLS.staff)
    .eq("office_id", officeId)
    .eq("active", true)
    .order("full_name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as OfficeStaffMember[];
}

/** Names for any staff id referenced on cases (includes inactive staff so history still resolves). */
async function staffNameMap(db: SupabaseClient, officeId: string): Promise<Map<string, string>> {
  const { data, error } = await db.from("office_staff").select("id,full_name").eq("office_id", officeId);
  if (error) throw error;
  return new Map(((data ?? []) as Array<{ id: string; full_name: string }>).map((s) => [s.id, s.full_name]));
}

function decorateCase(
  row: OfficeCaseRow,
  names: Map<string, string>,
  messagesCount: number,
  notesCount: number,
): OfficeCase {
  return {
    ...row,
    assignee_name: row.assignee_id ? (names.get(row.assignee_id) ?? null) : null,
    verified_by_name: row.verified_by ? (names.get(row.verified_by) ?? null) : null,
    created_by_name: row.created_by ? (names.get(row.created_by) ?? null) : null,
    messages_count: messagesCount,
    notes_count: notesCount,
  };
}

export async function listOfficeCases(ctx: OfficeContext): Promise<OfficeCase[]> {
  const { data, error } = await ctx.db
    .from("office_cases")
    .select(OFFICE_COLS.case)
    .eq("office_id", ctx.office.id)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  const rows = (data ?? []) as unknown as OfficeCaseRow[];
  const [names, messageRows, noteRows] = await Promise.all([
    staffNameMap(ctx.db, ctx.office.id),
    ctx.db.from("office_case_messages").select("case_id").eq("office_id", ctx.office.id),
    ctx.db.from("office_case_notes").select("case_id").eq("office_id", ctx.office.id),
  ]);
  if (messageRows.error) throw messageRows.error;
  if (noteRows.error) throw noteRows.error;
  const countBy = (list: Array<{ case_id: string }>) => {
    const counts = new Map<string, number>();
    for (const r of list) counts.set(r.case_id, (counts.get(r.case_id) ?? 0) + 1);
    return counts;
  };
  const messageCounts = countBy((messageRows.data ?? []) as Array<{ case_id: string }>);
  const noteCounts = countBy((noteRows.data ?? []) as Array<{ case_id: string }>);
  return rows.map((row) => decorateCase(row, names, messageCounts.get(row.id) ?? 0, noteCounts.get(row.id) ?? 0));
}

/** Loads a case only if it belongs to the caller's office, or throws 404. */
export async function getOfficeCaseRow(ctx: OfficeContext, rawId: string): Promise<OfficeCaseRow> {
  const id = parseId(rawId, "Case");
  const { data, error } = await ctx.db
    .from("office_cases")
    .select(OFFICE_COLS.case)
    .eq("id", id)
    .eq("office_id", ctx.office.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Case not found.");
  return data as unknown as OfficeCaseRow;
}

export async function buildOfficeCaseDetail(ctx: OfficeContext, row: OfficeCaseRow): Promise<OfficeCaseDetail> {
  const [names, messagesRes, notesRes, eventsRes] = await Promise.all([
    staffNameMap(ctx.db, ctx.office.id),
    ctx.db
      .from("office_case_messages")
      .select(OFFICE_COLS.message)
      .eq("case_id", row.id)
      .order("created_at", { ascending: true }),
    ctx.db.from("office_case_notes").select(OFFICE_COLS.note).eq("case_id", row.id).order("created_at", { ascending: true }),
    ctx.db
      .from("office_case_events")
      .select(OFFICE_COLS.event)
      .eq("case_id", row.id)
      .order("created_at", { ascending: false }),
  ]);
  if (messagesRes.error) throw messagesRes.error;
  if (notesRes.error) throw notesRes.error;
  if (eventsRes.error) throw eventsRes.error;
  const messages = (messagesRes.data ?? []) as unknown as OfficeCaseMessage[];
  const notes = (notesRes.data ?? []) as unknown as OfficeCaseNote[];
  const events = (eventsRes.data ?? []) as unknown as OfficeAuditEvent[];
  return {
    case: decorateCase(row, names, messages.length, notes.length),
    messages,
    notes,
    events,
  };
}

export async function loadOfficeCaseDetail(ctx: OfficeContext, rawId: string): Promise<OfficeCaseDetail> {
  const row = await getOfficeCaseRow(ctx, rawId);
  return buildOfficeCaseDetail(ctx, row);
}

type AuditMeta = Record<string, string | number | boolean | null>;

/** Appends a row to the append-only case audit trail (service role only). */
export async function officeAudit(
  ctx: OfficeContext,
  caseId: string,
  action: string,
  summary: string,
  metadata: AuditMeta = {},
): Promise<void> {
  const safe: AuditMeta = {};
  for (const [k, v] of Object.entries(metadata).slice(0, 10)) {
    safe[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 120) : v;
  }
  const { error } = await ctx.db.from("office_case_events").insert({
    case_id: caseId,
    office_id: ctx.office.id,
    actor_staff_id: ctx.staff.id,
    actor_name: ctx.staff.full_name,
    actor_role: ctx.staff.role,
    action,
    summary: summary.slice(0, 300),
    metadata: safe,
  });
  if (error) console.error("[office-audit] insert failed:", action, error.code ?? "unknown");
}
