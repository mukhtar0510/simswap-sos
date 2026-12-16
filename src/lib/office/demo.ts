import type { IncidentType } from "@/types/domain";
import type {
  AssignOfficeCaseRequest,
  CreateOfficeCaseRequest,
  CreateOfficeMessageRequest,
  CreateOfficeNoteRequest,
  OfficeAuditEvent,
  OfficeCase,
  OfficeCaseDetail,
  OfficeCaseMessage,
  OfficeCaseNote,
  OfficeCasePriority,
  OfficeCaseStatus,
  OfficeConfirmationState,
  OfficeMe,
  OfficeRole,
  OfficeStaffMember,
  OfficeVerificationDecision,
  RecordOfficeVerificationRequest,
  UpdateOfficeCaseRequest,
} from "@/types/office";
import { SENSITIVE_BLOCK_MESSAGE, detectSensitive } from "../validation/sensitive";
import { findOfficeById } from "./catalog";
import { OfficeApiError } from "./errors";
import {
  canAssignOthers,
  canEditAssignment,
  canTransitionCaseStatus,
  confirmationForDecision,
  isConclusiveDecision,
  needsSupervisorForStatus,
  officeChannelLabels,
  officeDecisionLabels,
  officePriorityLabels,
  officeStatusLabels,
} from "./rules";
import {
  clearDemoSession,
  demoNameFromEmail,
  demoRoleFromEmail,
  getDemoSession,
  setDemoSession,
  type DemoSession,
} from "./session";

/**
 * Browser-only demo backend for the office portal (used when Supabase is not configured).
 * It mirrors the server routes' rules and stores fictional cases in localStorage.
 */

const DB_KEY = "sos.office.demo.v2";

/** Fallback when localStorage is blocked (private mode or privacy settings). */
let memoryDb: DemoDb | null = null;

interface DemoOfficeData {
  cases: OfficeCase[];
  messages: OfficeCaseMessage[];
  notes: OfficeCaseNote[];
  events: OfficeAuditEvent[];
}

interface DemoDb {
  version: 2;
  offices: Record<string, DemoOfficeData>;
}

const TEAM: Record<OfficeRole, { name: string; local: string }> = {
  agent: { name: "Ada Obi", local: "ada.obi" },
  supervisor: { name: "Tunde Bakare", local: "tunde.bakare" },
  office_admin: { name: "Ifeoma Nwosu", local: "ifeoma.nwosu" },
};

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

const PHONE_RE = /^[+\d][\d\s()-]{6,23}$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;

function guardSensitiveText(...values: Array<string | null | undefined>): void {
  if (values.some((v) => v && detectSensitive(v).blocking)) {
    throw new OfficeApiError("validation_error", SENSITIVE_BLOCK_MESSAGE, 400);
  }
}

function meFromSession(session: DemoSession): OfficeMe | null {
  const selection = findOfficeById(session.office_id);
  if (!selection || selection.provider.id !== session.provider_id) return null;
  const role = demoRoleFromEmail(session.email);
  return {
    staff: {
      id: `demo-${selection.branch.id}-${role}`,
      office_id: selection.branch.id,
      full_name: demoNameFromEmail(session.email) || TEAM[role].name,
      email: session.email,
      role,
      active: true,
    },
    office: {
      id: selection.branch.id,
      provider_id: selection.provider.id,
      provider_name: selection.provider.name,
      branch_name: selection.branch.name,
      city: selection.branch.city,
      logo_path: selection.provider.logo,
    },
  };
}

function requireMe(): OfficeMe {
  const session = getDemoSession();
  const me = session ? meFromSession(session) : null;
  if (!me) throw new OfficeApiError("unauthorized", "Sign in to the office portal to continue.", 401);
  return me;
}

function demoDirectory(me: OfficeMe): OfficeStaffMember[] {
  const rows: OfficeStaffMember[] = (["agent", "supervisor", "office_admin"] as OfficeRole[]).map((role) => ({
    id: `demo-${me.office.id}-${role}`,
    office_id: me.office.id,
    full_name: TEAM[role].name,
    email: `${TEAM[role].local}@${me.office.provider_id}.office`,
    role,
    active: true,
  }));
  const idx = rows.findIndex((r) => r.id === me.staff.id);
  if (idx >= 0) rows[idx] = { ...me.staff };
  else rows.push(me.staff);
  return rows.sort((a, b) => a.full_name.localeCompare(b.full_name));
}

// ---------------------------------------------------------------- seed data (fictional)
interface SeedRow {
  ref: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  incidentType: IncidentType;
  priority: OfficeCasePriority;
  status: OfficeCaseStatus;
  summary: string;
  evidence: string | null;
  decision?: OfficeVerificationDecision;
  confirmation?: OfficeConfirmationState;
  resolvedAt?: string;
  assignedRole?: "agent" | "supervisor";
  message?: {
    direction: "outbound" | "inbound";
    channel: "email" | "sms" | "phone" | "in_person";
    subject: string | null;
    body: string;
    at: string;
  };
  note?: { body: string; at: string };
}

const PROVIDER_SEEDS: Record<string, SeedRow[]> = {
  mtn: [
    {
      ref: "4101",
      customerName: "T. Adeyemi (demo)",
      customerPhone: "0803 000 1042",
      customerEmail: "t.adeyemi@example.test",
      incidentType: "suspected_sim_swap",
      priority: "urgent",
      status: "new",
      summary:
        "Lost network at 06:40. Customer received a SIM change alert overnight and cannot make calls. Wants the office to check whether a replacement was made.",
      evidence: "2 items: chat screenshot, provider SMS screenshot",
    },
    {
      ref: "4098",
      customerName: "N. Okafor (demo)",
      customerPhone: "0806 000 3387",
      customerEmail: "n.okafor@example.test",
      incidentType: "lost_or_stolen_phone",
      priority: "high",
      status: "open",
      assignedRole: "supervisor",
      summary:
        "Phone stolen at a bus stop. Customer says the SIM was used to request a bank code. Submitted a screenshot of the bank alert.",
      evidence: "1 item: email screenshot",
      note: {
        body: "Customer called the office. The replacement log is being checked before any decision.",
        at: "2026-12-14T19:10:00.000Z",
      },
    },
    {
      ref: "4077",
      customerName: "A. Bello (demo)",
      customerPhone: "0903 000 7710",
      customerEmail: null,
      incidentType: "confirmed_unauthorized_swap",
      priority: "normal",
      status: "resolved",
      assignedRole: "supervisor",
      summary:
        "Customer visited the office on 12 Dec. A replacement was completed without their request. Office checked NIN and biometrics before recording the decision.",
      evidence: "3 items: chat screenshot, form photo, note",
      decision: "replacement_confirmed_unauthorized",
      confirmation: "provider_confirmed",
      resolvedAt: "2026-12-12T14:20:00.000Z",
    },
  ],
  airtel: [
    {
      ref: "4104",
      customerName: "C. Eze (demo)",
      customerPhone: "0802 000 5521",
      customerEmail: "c.eze@example.test",
      incidentType: "suspected_sim_swap",
      priority: "urgent",
      status: "new",
      summary:
        "Network dropped at midnight. A one-time code arrived for an account the customer does not recognise. Uploaded a chat screenshot with the alert.",
      evidence: "1 item: chat screenshot",
    },
    {
      ref: "4090",
      customerName: "F. Musa (demo)",
      customerPhone: "0708 000 2204",
      customerEmail: "f.musa@example.test",
      incidentType: "network_outage",
      priority: "normal",
      status: "waiting_customer",
      assignedRole: "supervisor",
      summary:
        "No service for two days in the customer's area. Office asked for a screenshot of the error message before checking the line.",
      evidence: "0 items so far",
      message: {
        direction: "outbound",
        channel: "email",
        subject: "More information needed for your SIM case",
        body: "Hello, please send a screenshot of the error message shown on your phone so the office can check the line. Do not send your PIN, OTP or password.",
        at: "2026-12-14T10:15:00.000Z",
      },
    },
    {
      ref: "4069",
      customerName: "B. Adebayo (demo)",
      customerPhone: "0802 000 9081",
      customerEmail: null,
      incidentType: "lost_or_stolen_phone",
      priority: "high",
      status: "resolved",
      assignedRole: "supervisor",
      summary:
        "Customer thought a replacement had happened after losing a phone. Office records show no SIM replacement on the line.",
      evidence: "1 item: note",
      decision: "no_replacement_found",
      confirmation: "provider_denied",
      resolvedAt: "2026-12-11T17:10:00.000Z",
    },
  ],
  glo: [
    {
      ref: "4106",
      customerName: "U. Nwosu (demo)",
      customerPhone: "0805 000 6640",
      customerEmail: "u.nwosu@example.test",
      incidentType: "suspected_sim_swap",
      priority: "high",
      status: "new",
      summary:
        "Calls go to another person. Customer received an alert about a SIM swap and attached an email screenshot and a provider SMS.",
      evidence: "2 items: email screenshot, provider SMS screenshot",
    },
    {
      ref: "4095",
      customerName: "K. Lawal (demo)",
      customerPhone: "0905 000 1138",
      customerEmail: "k.lawal@example.test",
      incidentType: "unsure",
      priority: "normal",
      status: "open",
      assignedRole: "supervisor",
      summary:
        "Customer lost service after a phone repair. Not sure whether the SIM was changed. Office is checking the replacement log.",
      evidence: "1 item: note",
      note: {
        body: "Customer is unsure if the SIM changed. Check the replacement log first.",
        at: "2026-12-14T14:00:00.000Z",
      },
    },
    {
      ref: "4071",
      customerName: "D. Obi (demo)",
      customerPhone: "0815 000 4477",
      customerEmail: null,
      incidentType: "confirmed_unauthorized_swap",
      priority: "urgent",
      status: "resolved",
      assignedRole: "supervisor",
      summary:
        "A proxy replacement form on file does not match the customer's details. Office checked NIN and biometrics and recorded the replacement.",
      evidence: "2 items: form photo, chat screenshot",
      decision: "replacement_confirmed_unauthorized",
      confirmation: "provider_confirmed",
      resolvedAt: "2026-12-11T16:05:00.000Z",
    },
  ],
  "9mobile": [
    {
      ref: "4108",
      customerName: "M. Ibrahim (demo)",
      customerPhone: "0809 000 8025",
      customerEmail: "m.ibrahim@example.test",
      incidentType: "suspected_sim_swap",
      priority: "urgent",
      status: "new",
      summary:
        "SIM stopped working. Customer received a bank alert they did not start and uploaded chat and email screenshots.",
      evidence: "2 items: chat screenshot, email screenshot",
    },
    {
      ref: "4092",
      customerName: "R. Chukwu (demo)",
      customerPhone: "0808 000 3916",
      customerEmail: "r.chukwu@example.test",
      incidentType: "network_outage",
      priority: "normal",
      status: "waiting_customer",
      assignedRole: "supervisor",
      summary: "Service has been down since yesterday morning. Customer will send a screenshot of the network error.",
      evidence: "0 items so far",
      message: {
        direction: "outbound",
        channel: "sms",
        subject: null,
        body: "Hello, please send a screenshot of the network error so our office can check the line. Do not send your PIN or OTP.",
        at: "2026-12-14T16:40:00.000Z",
      },
    },
    {
      ref: "4074",
      customerName: "H. Sanni (demo)",
      customerPhone: "0818 000 7093",
      customerEmail: null,
      incidentType: "lost_or_stolen_phone",
      priority: "high",
      status: "resolved",
      assignedRole: "supervisor",
      summary:
        "Customer found the lost phone and asked whether the SIM had been replaced. No replacement is on record for the line.",
      evidence: "1 item: note",
      decision: "no_replacement_found",
      confirmation: "provider_denied",
      resolvedAt: "2026-12-10T15:45:00.000Z",
    },
  ],
};

function seedOffice(office: OfficeMe["office"]): DemoOfficeData {
  const rows = PROVIDER_SEEDS[office.provider_id] ?? [];
  const data: DemoOfficeData = { cases: [], messages: [], notes: [], events: [] };
  const supervisorId = `demo-${office.id}-supervisor`;
  const agentId = `demo-${office.id}-agent`;

  for (const row of rows) {
    const caseId = `demo-${office.id}-${row.ref}`;
    const createdAt = `2026-12-${row.ref === "4101" || row.ref === "4104" || row.ref === "4106" || row.ref === "4108" ? "15" : "12"}T08:00:00.000Z`;
    const decided = isConclusiveDecision(row.decision ?? "none");
    const resolvedAt = row.resolvedAt ?? null;
    const assigneeId = row.assignedRole === "supervisor" ? supervisorId : row.assignedRole === "agent" ? agentId : null;
    const assigneeName = row.assignedRole === "supervisor" ? "Tunde Bakare" : row.assignedRole === "agent" ? "Ada Obi" : null;
    const decision = row.decision ?? "none";
    const lastActivity = row.message?.at ?? row.note?.at ?? resolvedAt ?? createdAt;

    const kase: OfficeCase = {
      id: caseId,
      case_ref: `CASE-${row.ref}`,
      office_id: office.id,
      customer_name: row.customerName,
      customer_phone: row.customerPhone,
      customer_email: row.customerEmail,
      incident_type: row.incidentType,
      priority: row.priority,
      status: row.status,
      summary: row.summary,
      evidence_summary: row.evidence,
      assignee_id: assigneeId,
      assignee_name: assigneeName,
      verification_decision: decision,
      verification_checked_nin: decided,
      verification_checked_biometrics: decided,
      verification_checked_form: decided,
      verification_checked_proxy: decided,
      verified_by: decided ? supervisorId : null,
      verified_by_name: decided ? "Tunde Bakare" : null,
      verified_at: decided ? resolvedAt : null,
      verification_note: null,
      customer_confirmation_state: row.confirmation ?? (decided ? confirmationForDecision(decision) : "unconfirmed"),
      created_by: agentId,
      created_by_name: "Ada Obi",
      resolved_at: resolvedAt,
      closed_at: null,
      created_at: createdAt,
      updated_at: lastActivity,
      messages_count: 0,
      notes_count: 0,
    };
    data.cases.push(kase);

    data.events.push({
      id: `${caseId}-e-create`,
      case_id: caseId,
      office_id: office.id,
      actor_staff_id: null,
      actor_name: "Customer intake",
      actor_role: "system",
      action: "case_created",
      summary: "Case record created from customer report",
      metadata: { incident_type: row.incidentType },
      created_at: createdAt,
    });

    if (decided && resolvedAt && row.decision) {
      data.events.push({
        id: `${caseId}-e-verify`,
        case_id: caseId,
        office_id: office.id,
        actor_staff_id: supervisorId,
        actor_name: "Tunde Bakare",
        actor_role: "supervisor",
        action: "verification_recorded",
        summary: `Verification recorded: ${officeDecisionLabels[row.decision]}`,
        metadata: { decision: row.decision },
        created_at: resolvedAt,
      });
    }

    if (row.note) {
      data.notes.push({
        id: `${caseId}-n-1`,
        case_id: caseId,
        body: row.note.body,
        author_staff_id: supervisorId,
        author_name: "Tunde Bakare",
        created_at: row.note.at,
      });
      data.events.push({
        id: `${caseId}-e-note`,
        case_id: caseId,
        office_id: office.id,
        actor_staff_id: supervisorId,
        actor_name: "Tunde Bakare",
        actor_role: "supervisor",
        action: "note_added",
        summary: "Internal note added",
        metadata: {},
        created_at: row.note.at,
      });
    }

    if (row.message) {
      data.messages.push({
        id: `${caseId}-m-1`,
        case_id: caseId,
        direction: row.message.direction,
        channel: row.message.channel,
        subject: row.message.subject,
        body: row.message.body,
        author_staff_id: supervisorId,
        author_name: "Tunde Bakare",
        created_at: row.message.at,
      });
      data.events.push({
        id: `${caseId}-e-msg`,
        case_id: caseId,
        office_id: office.id,
        actor_staff_id: supervisorId,
        actor_name: "Tunde Bakare",
        actor_role: "supervisor",
        action: "message_logged",
        summary: `Outbound ${officeChannelLabels[row.message.channel].toLowerCase()} message logged`,
        metadata: { direction: row.message.direction, channel: row.message.channel },
        created_at: row.message.at,
      });
    }
  }
  return data;
}

function loadDb(): DemoDb {
  if (typeof window === "undefined") return { version: 2, offices: {} };
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDb;
      if (parsed && parsed.version === 2 && parsed.offices && typeof parsed.offices === "object") {
        memoryDb = parsed;
        return parsed;
      }
    }
    if (memoryDb) return memoryDb;
  } catch {
    if (memoryDb) return memoryDb;
  }
  memoryDb = { version: 2, offices: {} };
  return memoryDb;
}

function saveDb(db: DemoDb): void {
  memoryDb = db;
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* storage blocked: the in-memory demo data lasts for this visit */
  }
}

function officeData(me: OfficeMe): DemoOfficeData {
  const db = loadDb();
  if (!db.offices[me.office.id]) {
    db.offices[me.office.id] = seedOffice(me.office);
    saveDb(db);
  }
  return db.offices[me.office.id];
}

function countBy(list: Array<{ case_id: string }>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const r of list) counts.set(r.case_id, (counts.get(r.case_id) ?? 0) + 1);
  return counts;
}

function decorateCases(data: DemoOfficeData): OfficeCase[] {
  const msgCounts = countBy(data.messages);
  const noteCounts = countBy(data.notes);
  return data.cases
    .map((c) => ({
      ...c,
      messages_count: msgCounts.get(c.id) ?? 0,
      notes_count: noteCounts.get(c.id) ?? 0,
    }))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

function getCaseOrThrow(data: DemoOfficeData, caseId: string): OfficeCase {
  const kase = data.cases.find((c) => c.id === caseId);
  if (!kase) throw new OfficeApiError("not_found", "Case not found.", 404);
  return kase;
}

function detailFor(data: DemoOfficeData, caseId: string): OfficeCaseDetail {
  const kase = getCaseOrThrow(data, caseId);
  const messages = data.messages.filter((m) => m.case_id === caseId).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const notes = data.notes.filter((n) => n.case_id === caseId).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const events = data.events.filter((e) => e.case_id === caseId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return {
    case: { ...kase, messages_count: messages.length, notes_count: notes.length },
    messages,
    notes,
    events,
  };
}

function pushAudit(
  data: DemoOfficeData,
  me: OfficeMe,
  caseId: string,
  action: string,
  summary: string,
  metadata: Record<string, string | number | boolean | null> = {},
  at = nowIso(),
): void {
  data.events.push({
    id: uid(),
    case_id: caseId,
    office_id: me.office.id,
    actor_staff_id: me.staff.id,
    actor_name: me.staff.full_name,
    actor_role: me.staff.role,
    action,
    summary: summary.slice(0, 300),
    metadata,
    created_at: at,
  });
}

// ---------------------------------------------------------------- public demo API
export function demoSignIn(providerId: string, officeId: string, email: string): OfficeMe {
  const selection = findOfficeById(officeId);
  if (!selection || selection.provider.id !== providerId) {
    throw new OfficeApiError("validation_error", "Choose a valid network office.", 400);
  }
  const session = setDemoSession(selection.provider.id, selection.branch.id, email);
  const me = session ? meFromSession(session) : null;
  if (!me) throw new OfficeApiError("validation_error", "Could not open a demo office session.", 400);
  return me;
}

export function demoGetMe(): OfficeMe | null {
  const session = getDemoSession();
  return session ? meFromSession(session) : null;
}

export function demoSignOut(): void {
  clearDemoSession();
}

export function demoListStaff(): OfficeStaffMember[] {
  return demoDirectory(requireMe());
}

export function demoListCases(): OfficeCase[] {
  const me = requireMe();
  return decorateCases(officeData(me));
}

export function demoGetCase(caseId: string): OfficeCaseDetail {
  const me = requireMe();
  return detailFor(officeData(me), caseId);
}

export function demoCreateCase(body: CreateOfficeCaseRequest): OfficeCaseDetail {
  const me = requireMe();
  const customerName = body.customer_name.trim();
  const customerPhone = body.customer_phone.trim();
  const customerEmail = body.customer_email ? body.customer_email.trim().toLowerCase() : null;
  const summary = body.summary.trim();
  const evidence = body.evidence_summary?.trim() || null;
  if (customerName.length < 2 || customerName.length > 120) {
    throw new OfficeApiError("validation_error", "Enter the customer name.", 400);
  }
  if (!PHONE_RE.test(customerPhone)) {
    throw new OfficeApiError("validation_error", "Enter a valid phone number.", 400);
  }
  if (customerEmail && (customerEmail.length > 200 || !EMAIL_RE.test(customerEmail))) {
    throw new OfficeApiError("validation_error", "Enter a valid email address.", 400);
  }
  if (summary.length < 5 || summary.length > 4000) {
    throw new OfficeApiError("validation_error", "Add a short description of the report.", 400);
  }
  if (evidence && evidence.length > 1000) {
    throw new OfficeApiError("validation_error", "Evidence summary is too long.", 400);
  }
  guardSensitiveText(customerName, customerEmail, summary, evidence);

  const db = loadDb();
  const data = db.offices[me.office.id] ?? seedOffice(me.office);
  db.offices[me.office.id] = data;

  const maxRef = data.cases.reduce((max, c) => {
    const n = Number(c.case_ref.replace(/\D/g, ""));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 4100);
  const now = nowIso();
  const id = uid();
  const kase: OfficeCase = {
    id,
    case_ref: `CASE-${maxRef + 1}`,
    office_id: me.office.id,
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    incident_type: body.incident_type,
    priority: body.priority,
    status: "new",
    summary,
    evidence_summary: evidence,
    assignee_id: null,
    assignee_name: null,
    verification_decision: "none",
    verification_checked_nin: false,
    verification_checked_biometrics: false,
    verification_checked_form: false,
    verification_checked_proxy: false,
    verified_by: null,
    verified_by_name: null,
    verified_at: null,
    verification_note: null,
    customer_confirmation_state: "unconfirmed",
    created_by: me.staff.id,
    created_by_name: me.staff.full_name,
    resolved_at: null,
    closed_at: null,
    created_at: now,
    updated_at: now,
    messages_count: 0,
    notes_count: 0,
  };
  data.cases.push(kase);
  pushAudit(data, me, id, "case_created", "Case created at the office", {
    incident_type: body.incident_type,
    priority: body.priority,
  });
  saveDb(db);
  return detailFor(data, id);
}

export function demoUpdateCase(caseId: string, body: UpdateOfficeCaseRequest): OfficeCaseDetail {
  const me = requireMe();
  const db = loadDb();
  const data = db.offices[me.office.id] ?? seedOffice(me.office);
  db.offices[me.office.id] = data;
  const kase = getCaseOrThrow(data, caseId);
  const now = nowIso();
  let changed = false;

  if (body.status !== undefined && body.status !== kase.status) {
    const to = body.status;
    if (!canTransitionCaseStatus(kase.status, to)) {
      throw new OfficeApiError(
        "conflict",
        `A case cannot move from "${officeStatusLabels[kase.status]}" to "${officeStatusLabels[to]}".`,
        409,
      );
    }
    if (needsSupervisorForStatus(kase.status, to) && !canAssignOthers(me.staff.role)) {
      throw new OfficeApiError("forbidden", "Only a supervisor or office admin can close or reopen this case.", 403);
    }
    const from = kase.status;
    kase.status = to;
    kase.closed_at = to === "closed" ? now : null;
    if (to === "open" && (from === "resolved" || from === "closed")) kase.resolved_at = null;
    pushAudit(
      data,
      me,
      caseId,
      "status_changed",
      `Status changed from ${officeStatusLabels[from]} to ${officeStatusLabels[to]}`,
      { from, to },
      now,
    );
    changed = true;
  }

  if (body.priority !== undefined && body.priority !== kase.priority) {
    const from = kase.priority;
    kase.priority = body.priority;
    pushAudit(
      data,
      me,
      caseId,
      "priority_changed",
      `Priority changed from ${officePriorityLabels[from]} to ${officePriorityLabels[body.priority]}`,
      { from, to: body.priority },
      now,
    );
    changed = true;
  }

  if (changed) {
    kase.updated_at = now;
    saveDb(db);
  }
  return detailFor(data, caseId);
}

export function demoAssignCase(caseId: string, body: AssignOfficeCaseRequest): OfficeCaseDetail {
  const me = requireMe();
  const db = loadDb();
  const data = db.offices[me.office.id] ?? seedOffice(me.office);
  db.offices[me.office.id] = data;
  const kase = getCaseOrThrow(data, caseId);
  const targetId = body.assignee_id;
  const directory = demoDirectory(me);
  const now = nowIso();
  if (!canEditAssignment(me.staff.role, kase.assignee_id, me.staff.id)) {
    throw new OfficeApiError("forbidden", "Only a supervisor or office admin can reassign another staff member's case.", 403);
  }
  if (targetId === kase.assignee_id) return detailFor(data, caseId);

  let targetName: string | null = null;
  if (targetId !== null) {
    const isSelf = targetId === me.staff.id;
    if (!isSelf && !canAssignOthers(me.staff.role)) {
      throw new OfficeApiError("forbidden", "Only a supervisor or office admin can assign a case to another staff member.", 403);
    }
    const target = isSelf ? me.staff : directory.find((s) => s.id === targetId);
    if (!target) throw new OfficeApiError("validation_error", "Choose an active staff member in this office.", 400);
    targetName = target.full_name;
  } else if (!canAssignOthers(me.staff.role) && kase.assignee_id !== me.staff.id) {
    throw new OfficeApiError("forbidden", "You can only release a case that is assigned to you.", 403);
  }

  const wasNew = kase.status === "new";
  kase.assignee_id = targetId;
  kase.assignee_name = targetName;
  if (targetId !== null) {
    pushAudit(data, me, caseId, "case_assigned", `Case assigned to ${targetName}`, { assignee_id: targetId }, now);
    if (wasNew) {
      kase.status = "open";
      pushAudit(data, me, caseId, "status_changed", "Status changed from New to Open (on assignment)", { from: "new", to: "open" }, now);
    }
  } else {
    pushAudit(data, me, caseId, "case_unassigned", "Case unassigned", {}, now);
  }
  kase.updated_at = now;
  saveDb(db);
  return detailFor(data, caseId);
}

export function demoAddMessage(caseId: string, body: CreateOfficeMessageRequest): OfficeCaseDetail {
  const me = requireMe();
  const db = loadDb();
  const data = db.offices[me.office.id] ?? seedOffice(me.office);
  db.offices[me.office.id] = data;
  const kase = getCaseOrThrow(data, caseId);
  if (body.direction === "inbound" && body.await_reply) {
    throw new OfficeApiError("validation_error", "await_reply only applies to outbound messages", 400);
  }
  const subject = body.subject?.trim() || null;
  const text = body.body.trim();
  if (subject && subject.length > 200) {
    throw new OfficeApiError("validation_error", "Subject is too long.", 400);
  }
  if (!text) throw new OfficeApiError("validation_error", "Write the message.", 400);
  if (text.length > 4000) throw new OfficeApiError("validation_error", "Message is too long.", 400);
  guardSensitiveText(subject, text);
  const now = nowIso();

  data.messages.push({
    id: uid(),
    case_id: caseId,
    direction: body.direction,
    channel: body.channel,
    subject,
    body: text,
    author_staff_id: me.staff.id,
    author_name: me.staff.full_name,
    created_at: now,
  });
  const channel = officeChannelLabels[body.channel].toLowerCase();
  pushAudit(
    data,
    me,
    caseId,
    "message_logged",
    body.direction === "outbound" ? `Outbound ${channel} message logged` : `Inbound ${channel} message logged`,
    { direction: body.direction, channel: body.channel },
    now,
  );

  let newStatus: OfficeCaseStatus | null = null;
  if (body.direction === "outbound" && body.await_reply && (kase.status === "new" || kase.status === "open")) {
    newStatus = "waiting_customer";
  } else if (body.direction === "inbound" && kase.status === "waiting_customer") {
    newStatus = "open";
  }
  if (newStatus) {
    const from = kase.status;
    kase.status = newStatus;
    pushAudit(
      data,
      me,
      caseId,
      "status_changed",
      `Status changed from ${officeStatusLabels[from]} to ${officeStatusLabels[newStatus]}`,
      { from, to: newStatus },
      now,
    );
  }
  kase.updated_at = now;
  saveDb(db);
  return detailFor(data, caseId);
}

export function demoAddNote(caseId: string, body: CreateOfficeNoteRequest): OfficeCaseDetail {
  const me = requireMe();
  const db = loadDb();
  const data = db.offices[me.office.id] ?? seedOffice(me.office);
  db.offices[me.office.id] = data;
  const kase = getCaseOrThrow(data, caseId);
  const text = body.body.trim();
  if (!text) throw new OfficeApiError("validation_error", "Write a note.", 400);
  if (text.length > 4000) throw new OfficeApiError("validation_error", "Note is too long.", 400);
  guardSensitiveText(text);
  const now = nowIso();

  data.notes.push({
    id: uid(),
    case_id: caseId,
    body: text,
    author_staff_id: me.staff.id,
    author_name: me.staff.full_name,
    created_at: now,
  });
  pushAudit(data, me, caseId, "note_added", "Internal note added", {}, now);
  kase.updated_at = now;
  saveDb(db);
  return detailFor(data, caseId);
}

export function demoRecordVerification(caseId: string, body: RecordOfficeVerificationRequest): OfficeCaseDetail {
  const me = requireMe();
  const db = loadDb();
  const data = db.offices[me.office.id] ?? seedOffice(me.office);
  db.offices[me.office.id] = data;
  const kase = getCaseOrThrow(data, caseId);

  if (kase.status === "closed") {
    throw new OfficeApiError("conflict", "Reopen the case before recording a verification.", 409);
  }
  const conclusive = isConclusiveDecision(body.decision);
  if (conclusive && !(body.checked_nin && body.checked_biometrics)) {
    throw new OfficeApiError("validation_error", "Complete the NIN and biometric checks before recording this decision.", 400);
  }
  const existingConclusive = isConclusiveDecision(kase.verification_decision);
  if (existingConclusive && !canAssignOthers(me.staff.role)) {
    throw new OfficeApiError("forbidden", "Only a supervisor or office admin can change a recorded verification decision.", 403);
  }
  const note = body.note?.trim() || null;
  if (note && note.length > 2000) {
    throw new OfficeApiError("validation_error", "Verification note is too long.", 400);
  }
  guardSensitiveText(note);

  const now = nowIso();
  const oldStatus = kase.status;
  kase.verification_decision = body.decision;
  kase.verification_checked_nin = body.checked_nin;
  kase.verification_checked_biometrics = body.checked_biometrics;
  kase.verification_checked_form = body.checked_form;
  kase.verification_checked_proxy = body.checked_proxy;
  kase.verification_note = note;
  kase.verified_by = me.staff.id;
  kase.verified_by_name = me.staff.full_name;
  kase.verified_at = now;

  if (conclusive) {
    kase.status = "resolved";
    kase.resolved_at = now;
    kase.closed_at = null;
    kase.customer_confirmation_state = confirmationForDecision(body.decision);
  } else {
    if (oldStatus === "resolved") {
      kase.status = "open";
      kase.resolved_at = null;
      kase.closed_at = null;
    }
    kase.customer_confirmation_state = "unconfirmed";
  }
  kase.updated_at = now;

  pushAudit(
    data,
    me,
    caseId,
    existingConclusive ? "verification_updated" : "verification_recorded",
    `Verification recorded: ${officeDecisionLabels[body.decision]}`,
    { decision: body.decision, nin: body.checked_nin, biometrics: body.checked_biometrics },
    now,
  );
  if (kase.status !== oldStatus) {
    pushAudit(
      data,
      me,
      caseId,
      "status_changed",
      `Status changed from ${officeStatusLabels[oldStatus]} to ${officeStatusLabels[kase.status]}`,
      { from: oldStatus, to: kase.status },
      now,
    );
  }
  saveDb(db);
  return detailFor(data, caseId);
}

export function demoReset(): void {
  memoryDb = { version: 2, offices: {} };
  try {
    window.localStorage.removeItem(DB_KEY);
  } catch {
    /* ignore */
  }
}
