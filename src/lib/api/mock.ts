/**
 * In-browser mock backend for demo mode. Persists to localStorage.
 * All people, providers and content here are FICTIONAL. Knowledge sources are placeholders.
 * No real phone numbers, reference formats, deadlines or regulator rules appear here.
 */
import { canTransition } from "@/lib/incidents/status";
import { sortActions } from "@/lib/plan";
import { confirmationLabels, incidentTypeLabels } from "@/lib/labels";
import { ApiClientError } from "./errors";
import type {
  CreateComplaintRequest,
  CreateDependencyRequest,
  CreateEventRequest,
  CreateIncidentRequest,
  IncidentListItem,
  ReviewFactRequest,
  UpdateActionRequest,
  UpdateComplaintRequest,
  UpdateDependencyRequest,
  UpdateIncidentRequest,
  UpdateProfileRequest,
} from "@/types/api";
import type {
  ComplaintDraft,
  Evidence,
  ExtractedFact,
  IdentityDependency,
  Incident,
  IncidentDetail,
  IncidentSummary,
  KnowledgeSource,
  Profile,
  RecoveryAction,
  SourceCitation,
  TimelineEvent,
} from "@/types/domain";

const KEY = "sos.mock.v1";
const DEMO_USER = "demo-user";

interface Store {
  profile: Profile;
  incidents: Incident[];
  evidence: Evidence[];
  facts: ExtractedFact[];
  timeline: TimelineEvent[];
  actions: RecoveryAction[];
  dependencies: IdentityDependency[];
  complaints: ComplaintDraft[];
}

// ---------- Placeholder knowledge sources ----------

const CHECKED = "2026-12-01T09:00:00.000Z";
export const MOCK_SOURCES: KnowledgeSource[] = [
  {
    id: "src-ncc-complaints",
    organization: "Nigerian Communications Commission (NCC)",
    title: "[Placeholder] Consumer complaint process — verify before use",
    url: "https://ncc.gov.ng",
    published_at: null,
    last_checked_at: CHECKED,
    source_status: "needs_review",
    topic_tags: ["complaints", "regulator", "mobile"],
    excerpt: "Placeholder entry. Open the official site to find the current complaint process.",
  },
  {
    id: "src-provider-sim",
    organization: "Example Mobile (fictional provider)",
    title: "[Placeholder] SIM replacement and account support — verify before use",
    url: "https://example.com",
    published_at: null,
    last_checked_at: CHECKED,
    source_status: "needs_review",
    topic_tags: ["provider", "sim replacement", "support"],
    excerpt: "Placeholder entry for a provider support page. Use your provider's own official channel.",
  },
  {
    id: "src-cbn-consumer",
    organization: "Central Bank of Nigeria (CBN)",
    title: "[Placeholder] Consumer protection and bank complaints — verify before use",
    url: "https://www.cbn.gov.ng",
    published_at: null,
    last_checked_at: CHECKED,
    source_status: "needs_review",
    topic_tags: ["bank", "complaints", "consumer protection"],
    excerpt: "Placeholder entry. Check the official site for how to escalate a bank complaint.",
  },
  {
    id: "src-ndpc",
    organization: "Nigeria Data Protection Commission (NDPC)",
    title: "[Placeholder] Personal data rights and complaints — verify before use",
    url: "https://ndpc.gov.ng",
    published_at: null,
    last_checked_at: CHECKED,
    source_status: "needs_review",
    topic_tags: ["privacy", "data protection"],
    excerpt: "Placeholder entry about personal data rights. Verify on the official site.",
  },
];

function cite(id: string, section: string | null = null): SourceCitation {
  const s = MOCK_SOURCES.find((x) => x.id === id) ?? MOCK_SOURCES[0]!;
  return {
    source_id: s.id,
    organization: s.organization,
    title: s.title,
    url: s.url,
    section,
    excerpt: s.excerpt,
    last_checked_at: s.last_checked_at,
    source_status: s.source_status,
  };
}

// ---------- Storage ----------

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function seed(): Store {
  const t = Date.now();
  const iso = (msAgo: number) => new Date(t - msAgo).toISOString();
  const H = 3600_000;
  const incidentId = "7f3a1c52-4b8e-4d1a-9c63-2e5b0a9d8f14";
  const noteId = uid();
  const incident: Incident = {
    id: incidentId,
    user_id: DEMO_USER,
    incident_type: "suspected_sim_swap",
    status: "submitted",
    confirmation_state: "unconfirmed",
    provider_name: "Example Mobile",
    occurred_at: iso(30 * H),
    occurred_at_uncertain: false,
    user_description:
      "Demo case (fictional). My phone lost signal in the morning and showed 'No service'. Later I got an email saying a SIM change was requested on my line. I did not ask for one.",
    has_number_access: false,
    reference_number: null,
    summary: null,
    created_at: iso(29 * H),
    updated_at: iso(29 * H),
    closed_at: null,
  };
  return {
    profile: { id: DEMO_USER, display_name: "Demo user", email: null },
    incidents: [incident],
    evidence: [
      {
        id: noteId,
        incident_id: incidentId,
        file_name: null,
        mime_type: null,
        size_bytes: null,
        description:
          "The email said a SIM change was requested on my line. It arrived about an hour after my phone lost signal.",
        event_at: iso(29 * H),
        extracted_text: null,
        extraction_status: "not_started",
        extraction_confidence: null,
        provenance: "reported",
        created_at: iso(29 * H),
      },
    ],
    facts: [],
    timeline: [
      {
        id: uid(),
        incident_id: incidentId,
        event_type: "service_lost",
        description: "Phone showed 'No service' and calls stopped working.",
        event_at: iso(30 * H),
        provenance: "reported",
        confidence: null,
        source_evidence_id: null,
        created_at: iso(29 * H),
      },
    ],
    actions: [],
    dependencies: [
      dep(incidentId, "Primary email", "email", iso(29 * H)),
      dep(incidentId, "Bank mobile app", "banking", iso(29 * H)),
      dep(incidentId, "Messaging app", "messaging", iso(29 * H)),
    ],
    complaints: [],
  };
}

function dep(incident_id: string, service_name: string, group: IdentityDependency["group"], created_at: string): IdentityDependency {
  return { id: uid(), incident_id, service_name, group, status: "not_checked", notes: null, created_at };
}

function load(): Store {
  if (typeof window === "undefined") {
    throw new ApiClientError("internal_error", "Demo data is only available in the browser.", 500);
  }
  const raw = window.localStorage.getItem(KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as Store;
    } catch {
      /* fall through to reseed */
    }
  }
  const s = seed();
  save(s);
  return s;
}

function save(s: Store) {
  window.localStorage.setItem(KEY, JSON.stringify(s));
}

function fail(code: ConstructorParameters<typeof ApiClientError>[0], message: string, status: number): never {
  throw new ApiClientError(code, message, status);
}

function findIncident(s: Store, id: string): Incident {
  return s.incidents.find((i) => i.id === id) ?? fail("not_found", "That incident was not found.", 404);
}

function touch(i: Incident) {
  i.updated_at = now();
}

function detailOf(s: Store, id: string): IncidentDetail {
  const incident = findIncident(s, id);
  return {
    incident,
    evidence: s.evidence.filter((e) => e.incident_id === id),
    facts: s.facts.filter((f) => f.incident_id === id),
    timeline: s.timeline.filter((e) => e.incident_id === id),
    actions: sortActions(s.actions.filter((a) => a.incident_id === id)),
    dependencies: s.dependencies.filter((d) => d.incident_id === id),
    complaints: s.complaints.filter((c) => c.incident_id === id),
  };
}

// ---------- Profile / data ----------

export function getDemoProfile(): Profile {
  return load().profile;
}
export function updateDemoProfile(display_name: string): Profile {
  const s = load();
  s.profile.display_name = display_name || null;
  save(s);
  return s.profile;
}
export async function getProfile(): Promise<Profile> {
  return getDemoProfile();
}
export async function updateProfile(body: UpdateProfileRequest): Promise<Profile> {
  return updateDemoProfile(body.display_name?.trim() ?? "");
}
/** Demo account deletion: wipes local demo data and ends the demo session. */
export async function deleteAccount(): Promise<void> {
  resetDemoData();
  window.localStorage.removeItem("sos.demo.session");
}
/** Deletes every demo incident and related record. Starts empty (does not reseed). */
export function clearAllDemoData() {
  const empty: Store = {
    profile: load().profile,
    incidents: [],
    evidence: [],
    facts: [],
    timeline: [],
    actions: [],
    dependencies: [],
    complaints: [],
  };
  save(empty);
}
/** Removes demo storage entirely; the next load reseeds the fictional case. */
export function resetDemoData() {
  window.localStorage.removeItem(KEY);
}

// ---------- Incidents ----------

export async function listIncidents(): Promise<IncidentListItem[]> {
  await sleep(150);
  const s = load();
  return [...s.incidents]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((i) => {
      const acts = sortActions(s.actions.filter((a) => a.incident_id === i.id));
      return {
        ...i,
        actions_total: acts.length,
        actions_completed: acts.filter((a) => a.status === "completed").length,
        next_action_title: acts.find((a) => a.status !== "completed")?.title ?? null,
      };
    });
}

export async function getIncident(id: string): Promise<IncidentDetail> {
  await sleep(150);
  return detailOf(load(), id);
}

export async function createIncident(body: CreateIncidentRequest): Promise<Incident> {
  await sleep(300);
  const s = load();
  if (!body.user_description.trim()) fail("validation_error", "Please describe what happened.", 400);
  const t = now();
  const incident: Incident = {
    id: uid(),
    user_id: DEMO_USER,
    ...body,
    status: "submitted",
    // Never upgrade confirmation on our own: use exactly what the user selected.
    confirmation_state: body.confirmation_state,
    summary: null,
    created_at: t,
    updated_at: t,
    closed_at: null,
  };
  s.incidents.push(incident);
  save(s);
  return incident;
}

export async function updateIncident(id: string, body: UpdateIncidentRequest): Promise<Incident> {
  await sleep(200);
  const s = load();
  const i = findIncident(s, id);
  if (body.status && !canTransition(i.status, body.status)) {
    fail("conflict", "That status change is not allowed from the current status.", 409);
  }
  const { status, ...rest } = body;
  Object.assign(i, rest);
  if (status) {
    i.status = status;
    i.closed_at = status === "closed" ? now() : null;
  }
  touch(i);
  save(s);
  return i;
}

// ---------- Evidence ----------

const ALLOWED = ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"];
const SENSITIVE = /\b(password|passcode|pin|otp|bvn|cvv)\b\s*(is|[:=])/i;

export async function uploadEvidence(
  incidentId: string,
  form: FormData,
  onProgress?: (pct: number) => void,
): Promise<Evidence> {
  const s0 = load();
  findIncident(s0, incidentId);
  const file = form.get("file");
  const description = String(form.get("description") ?? "").trim();
  const eventAt = form.get("event_at");
  const hasFile = file instanceof File && file.size > 0;

  if (!hasFile && !description) fail("validation_error", "Add a file or write a note.", 400);
  if (hasFile) {
    if (!ALLOWED.includes(file.type)) fail("upload_rejected", "That file type is not allowed.", 415);
    if (file.size > 4 * 1024 * 1024) fail("upload_rejected", "File is too large (maximum 4 MB).", 413);
  }
  let text: string | null = null;
  if (hasFile && file.type === "text/plain") text = (await file.text()).slice(0, 20000);
  if (!hasFile) text = description;
  if (text && SENSITIVE.test(text)) {
    fail(
      "validation_error",
      "This looks like it may include a password, PIN or one-time code. Remove it and try again.",
      400,
    );
  }

  for (let p = 0; p <= 100; p += 20) {
    onProgress?.(p);
    await sleep(90);
  }

  const s = load();
  const ev: Evidence = {
    id: uid(),
    incident_id: incidentId,
    file_name: hasFile ? file.name : null,
    mime_type: hasFile ? file.type : null,
    size_bytes: hasFile ? file.size : null,
    description: description || (hasFile ? file.name : ""),
    event_at: typeof eventAt === "string" && eventAt ? eventAt : null,
    extracted_text: text,
    extraction_status: "not_started",
    extraction_confidence: null,
    provenance: "reported",
    created_at: now(),
  };
  s.evidence.push(ev);
  touch(findIncident(s, incidentId));
  save(s);
  return ev;
}

export async function deleteEvidence(incidentId: string, evidenceId: string): Promise<{ id: string }> {
  await sleep(200);
  const s = load();
  findIncident(s, incidentId);
  s.evidence = s.evidence.filter((e) => e.id !== evidenceId);
  s.facts = s.facts.filter((f) => f.source_evidence_id !== evidenceId);
  s.timeline = s.timeline.filter((t) => t.source_evidence_id !== evidenceId);
  save(s);
  return { id: evidenceId };
}

// ---------- Timeline ----------

export async function createEvent(incidentId: string, body: CreateEventRequest): Promise<TimelineEvent> {
  await sleep(200);
  const s = load();
  findIncident(s, incidentId);
  if (!body.description.trim()) fail("validation_error", "Describe what happened.", 400);
  const ev: TimelineEvent = {
    id: uid(),
    incident_id: incidentId,
    event_type: body.event_type,
    description: body.description.trim(),
    event_at: body.event_at,
    provenance: "reported",
    confidence: null,
    source_evidence_id: null,
    created_at: now(),
  };
  s.timeline.push(ev);
  touch(findIncident(s, incidentId));
  save(s);
  return ev;
}

// ---------- Analysis ----------

const REF_RE = /(?:ref(?:erence)?|ticket|case)\s*(?:no\.?|number|#|:|-)?\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{4,})/i;

export async function analyzeIncident(incidentId: string): Promise<IncidentDetail> {
  const s0 = load();
  const inc0 = findIncident(s0, incidentId);
  if (canTransition(inc0.status, "analyzing")) {
    inc0.status = "analyzing";
    save(s0);
  }
  await sleep(800);

  const s = load();
  const inc = findIncident(s, incidentId);
  const evidence = s.evidence.filter((e) => e.incident_id === incidentId);

  // Extract details from evidence not yet processed. Demo mode only reads plain text and notes.
  for (const ev of evidence) {
    if (s.facts.some((f) => f.source_evidence_id === ev.id)) continue;
    const facts: Array<Pick<ExtractedFact, "field" | "value" | "confidence">> = [];
    const m = ev.extracted_text ? REF_RE.exec(ev.extracted_text) : null;
    if (m?.[1]) facts.push({ field: "reference_number", value: m[1], confidence: "medium" });
    if (ev.file_name && ev.mime_type !== "text/plain") {
      facts.push({
        field: "message_type",
        value: `File "${ev.file_name}" (contents are not read in demo mode)`,
        confidence: "low",
      });
    }
    if (ev.event_at) facts.push({ field: "event_date", value: ev.event_at, confidence: "medium" });
    for (const f of facts) {
      s.facts.push({
        id: uid(),
        incident_id: incidentId,
        source_evidence_id: ev.id,
        review_state: "pending",
        corrected_value: null,
        ...f,
      });
    }
    ev.extraction_status = facts.length ? "needs_review" : "reviewed";
    ev.extraction_confidence = facts.length ? "low" : null;
    if (ev.event_at && !s.timeline.some((t) => t.source_evidence_id === ev.id)) {
      s.timeline.push({
        id: uid(),
        incident_id: incidentId,
        event_type: "other",
        description: `Evidence dated: ${ev.file_name ?? ev.description.slice(0, 80)}`,
        event_at: ev.event_at,
        provenance: "extracted",
        confidence: "medium",
        source_evidence_id: ev.id,
        created_at: now(),
      });
    }
  }

  const facts = s.facts.filter((f) => f.incident_id === incidentId);
  const actions = s.actions.filter((a) => a.incident_id === incidentId);
  const timeline = s.timeline.filter((t) => t.incident_id === incidentId);
  const pending = facts.filter((f) => f.review_state === "pending").length;

  const summary: IncidentSummary = {
    reported: [
      `You described this as: ${incidentTypeLabels[inc.incident_type]}.`,
      inc.provider_name ? `Provider you named: ${inc.provider_name}.` : "You did not name a provider.",
      inc.occurred_at_uncertain || !inc.occurred_at
        ? "You are not sure when it happened."
        : `You reported it around ${inc.occurred_at.slice(0, 16).replace("T", " ")} (UTC).`,
      inc.has_number_access === false
        ? "You said you cannot currently use your number."
        : inc.has_number_access === true
          ? "You said you can still use your number."
          : "You are not sure whether you can still use your number.",
    ],
    evidence_available: evidence.length
      ? evidence.map((e) => (e.file_name ? `File: ${e.file_name}` : `Note: ${e.description.slice(0, 80)}`))
      : [],
    uncertain: [
      inc.confirmation_state === "unconfirmed"
        ? "Your provider has not confirmed a SIM replacement. Loss of service can have other causes."
        : `Confirmation: ${confirmationLabels[inc.confirmation_state]}.`,
      ...(pending ? [`${pending} extracted detail${pending === 1 ? "" : "s"} still need your review.`] : []),
    ],
    done: [
      "Incident record created.",
      ...actions.filter((a) => a.status === "completed").map((a) => `Completed: ${a.title}`),
    ],
    missing: [
      ...(evidence.length === 0 ? ["Evidence (a screenshot, message or note)."] : []),
      ...(!inc.reference_number ? ["A provider reference number, if you have one."] : []),
      ...(!timeline.some((t) => t.event_type === "provider_contacted")
        ? ["A record of when you contacted your provider."]
        : []),
    ],
    warnings: [
      "This summary is based on what you entered. It does not confirm that a SIM replacement happened.",
      "Demo mode: this summary is generated locally from your entries, not by a live AI model.",
    ],
    model: "demo-mock",
    generated_at: now(),
  };
  inc.summary = summary;
  if (inc.status !== "in_progress" && inc.status !== "awaiting_response" && canTransition(inc.status, "action_required"))
    inc.status = "action_required";
  touch(inc);
  save(s);
  return detailOf(s, incidentId);
}

export async function reviewFact(incidentId: string, factId: string, body: ReviewFactRequest): Promise<ExtractedFact> {
  await sleep(150);
  const s = load();
  findIncident(s, incidentId);
  const f = s.facts.find((x) => x.id === factId && x.incident_id === incidentId) ?? fail("not_found", "Fact not found.", 404);
  if (body.review_state === "corrected" && !body.corrected_value?.trim()) {
    fail("validation_error", "Enter the corrected value.", 400);
  }
  f.review_state = body.review_state;
  f.corrected_value = body.review_state === "corrected" ? (body.corrected_value ?? "").trim() : null;
  save(s);
  return f;
}

// ---------- Recovery plan ----------

export async function generateRecoveryPlan(incidentId: string): Promise<RecoveryAction[]> {
  await sleep(800);
  const s = load();
  const inc = findIncident(s, incidentId);
  const noAccess = inc.has_number_access === false;
  const t = now();
  const mk = (
    n: number,
    title: string,
    why: string,
    prepare: string[],
    priority: RecoveryAction["priority"],
    source: SourceCitation | null,
  ): RecoveryAction => ({
    id: uid(),
    incident_id: incidentId,
    title,
    why_it_matters: why,
    prepare,
    priority,
    status: "not_started",
    source,
    notes: null,
    completed_at: null,
    sort_order: n,
    created_at: t,
    updated_at: t,
  });
  const fresh: RecoveryAction[] = [
    mk(
      1,
      "Contact your provider through its official channel",
      noAccess
        ? "Your provider is the only party that can tell you whether your SIM was replaced and what it can do about it. Use another phone or a store visit if your number is not working."
        : "Your provider is the only party that can tell you whether your SIM was replaced and what it can do about it.",
      ["Your phone number", "The date and time service stopped", "A valid ID, if the provider asks for one"],
      "urgent",
      cite("src-provider-sim", "Support channels"),
    ),
    mk(
      2,
      "Contact your bank through an official channel",
      "Banks can tell you what they can do about accounts that use this number for alerts or verification. Use the number on your card, the official app or the bank's website, not a link or number from a message.",
      ["Bank name", "Which accounts use this number", "Recent transactions you do not recognise, if any"],
      "urgent",
      null,
    ),
    mk(
      3,
      "Check your primary email from a device you trust",
      "Email often receives reset links for other services. Look for security alerts or changes you did not make.",
      ["A trusted device", "The email address you use for most services"],
      "high",
      null,
    ),
    mk(
      4,
      "List the services that use this number",
      "Knowing which accounts send codes or alerts to this number helps you decide what to review first. Add them to the identity map yourself.",
      ["Banking apps", "Email", "Messaging and social accounts"],
      "high",
      null,
    ),
    mk(
      5,
      "Review security settings on your most important accounts",
      "Where a service lets you, review sign-in methods and recovery options from a device you trust. Do this on the service's own official app or website.",
      ["Access to each account", "A trusted device"],
      "high",
      null,
    ),
    mk(
      6,
      "Keep a record of everything",
      "Dates, reference numbers and screenshots make any complaint clearer. Add them to the evidence tab and timeline.",
      ["Screenshots of messages", "Reference numbers", "Names of people you spoke with"],
      "normal",
      null,
    ),
    mk(
      7,
      "Generate a complaint draft, change it and submit it yourself",
      "If your provider's response is not enough, you can prepare a written complaint. Check the cited source for the official complaint channel.",
      ["Your record from the evidence tab and timeline", "Any provider reference number"],
      "normal",
      cite("src-ncc-complaints", "Complaints"),
    ),
  ];
  // Keep progress on actions that already existed with the same title.
  const existing = s.actions.filter((a) => a.incident_id === incidentId);
  for (const a of fresh) {
    const prev = existing.find((e) => e.title === a.title);
    if (prev) {
      a.status = prev.status;
      a.notes = prev.notes;
      a.completed_at = prev.completed_at;
    }
  }
  s.actions = [...s.actions.filter((a) => a.incident_id !== incidentId), ...fresh];
  if (inc.status === "submitted" || inc.status === "failed_analysis") inc.status = "action_required";
  touch(inc);
  save(s);
  return sortActions(fresh);
}

export async function updateAction(incidentId: string, actionId: string, body: UpdateActionRequest): Promise<RecoveryAction> {
  await sleep(150);
  const s = load();
  const inc = findIncident(s, incidentId);
  const a = s.actions.find((x) => x.id === actionId && x.incident_id === incidentId) ?? fail("not_found", "Action not found.", 404);
  if (body.status) {
    a.status = body.status;
    a.completed_at = body.status === "completed" ? now() : null;
    if (body.status === "in_progress" && inc.status === "action_required" && canTransition(inc.status, "in_progress")) {
      inc.status = "in_progress";
    }
  }
  if (body.notes !== undefined) a.notes = body.notes;
  a.updated_at = now();
  touch(inc);
  save(s);
  return a;
}

// ---------- Dependencies ----------

export async function createDependency(incidentId: string, body: CreateDependencyRequest): Promise<IdentityDependency> {
  await sleep(150);
  const s = load();
  findIncident(s, incidentId);
  const name = body.service_name.trim();
  if (!name) fail("validation_error", "Enter a service name.", 400);
  const d = dep(incidentId, name, body.group, now());
  d.notes = body.notes ?? null;
  s.dependencies.push(d);
  save(s);
  return d;
}

export async function updateDependency(incidentId: string, depId: string, body: UpdateDependencyRequest): Promise<IdentityDependency> {
  await sleep(120);
  const s = load();
  const d = s.dependencies.find((x) => x.id === depId && x.incident_id === incidentId) ?? fail("not_found", "Service not found.", 404);
  if (body.status) d.status = body.status;
  if (body.notes !== undefined) d.notes = body.notes;
  save(s);
  return d;
}

export async function deleteDependency(incidentId: string, depId: string): Promise<{ id: string }> {
  await sleep(120);
  const s = load();
  findIncident(s, incidentId);
  s.dependencies = s.dependencies.filter((d) => d.id !== depId);
  save(s);
  return { id: depId };
}

// ---------- Complaints ----------

const MISSING_RE = /\[MISSING:[^\]]*\]/g;
function missingIn(text: string): string[] {
  return Array.from(new Set((text.match(MISSING_RE) ?? []).map((m) => m.slice(1, -1).replace(/^MISSING:\s*/, ""))));
}

export async function createComplaint(incidentId: string, body: CreateComplaintRequest): Promise<ComplaintDraft> {
  await sleep(800);
  const s = load();
  const inc = findIncident(s, incidentId);
  const evidence = s.evidence.filter((e) => e.incident_id === incidentId);
  const timeline = s.timeline.filter((e) => e.incident_id === incidentId);
  const contacted = timeline.find((e) => e.event_type === "provider_contacted");
  const acceptedRef = s.facts.find(
    (f) => f.incident_id === incidentId && f.field === "reference_number" && (f.review_state === "accepted" || f.review_state === "corrected"),
  );
  const ref = inc.reference_number ?? (acceptedRef ? (acceptedRef.corrected_value ?? acceptedRef.value) : null);
  const when =
    inc.occurred_at && !inc.occurred_at_uncertain
      ? inc.occurred_at.slice(0, 16).replace("T", " ") + " UTC"
      : "[MISSING: date and time you lost service]";

  const recipient: Record<typeof body.recipient_type, { to: string; subject: string; ask: string; sources: string[] }> = {
    mobile_provider: {
      to: inc.provider_name ? `${inc.provider_name} customer support` : "[MISSING: provider name]",
      subject: "Report of a suspected unauthorized SIM replacement",
      ask: "Please tell me in writing whether a SIM replacement was processed on my line, how it was requested, and what steps you can take to protect my line and restore my service.",
      sources: ["src-provider-sim"],
    },
    regulator: {
      to: "Nigerian Communications Commission (NCC) consumer affairs",
      subject: "Complaint about a suspected unauthorized SIM replacement",
      ask: "Please review this complaint and advise me on the next steps available to me.",
      sources: ["src-ncc-complaints"],
    },
    bank: {
      to: "[MISSING: bank name] customer care",
      subject: "Notice of a suspected SIM replacement affecting my phone number",
      ask: "Please advise what steps are available to protect my accounts that use this phone number, and tell me how to review recent activity.",
      sources: ["src-cbn-consumer"],
    },
    other: {
      to: "[MISSING: recipient name]",
      subject: "Report of a suspected unauthorized SIM replacement",
      ask: "Please review this report and advise me on the next steps available to me.",
      sources: ["src-ncc-complaints"],
    },
  };
  const r = recipient[body.recipient_type];

  const lines = [
    `To: ${r.to}`,
    `Subject: ${r.subject}`,
    "",
    "Hello,",
    "",
    "I am writing to report a suspected unauthorized SIM replacement on my phone number.",
    "",
    "Phone number: [MISSING: your phone number — add it only in the official channel you submit through]",
    `Provider: ${inc.provider_name ?? "[MISSING: provider name]"}`,
    `When service was lost: ${when}`,
    `Reference number: ${ref ?? "[MISSING: provider reference number, if you have one]"}`,
    "",
    "What happened (in my words):",
    inc.user_description,
    "",
    "What I have done so far:",
    contacted
      ? `- Contacted my provider: ${contacted.description}`
      : "- Contacted my provider: [MISSING: date you contacted the provider and how]",
    "",
    evidence.length
      ? "Evidence I can provide:\n" + evidence.map((e) => `- ${e.file_name ?? "Note"}: ${e.description.slice(0, 120)}`).join("\n")
      : "Evidence I can provide: [MISSING: describe any screenshots or messages you can provide]",
    "",
    "What I am asking:",
    r.ask,
    "",
    "Regards,",
    "[MISSING: your full name]",
  ];
  const content = lines.join("\n");
  const t = now();
  const draft: ComplaintDraft = {
    id: uid(),
    incident_id: incidentId,
    recipient_type: body.recipient_type,
    subject: r.subject,
    draft_content: content,
    missing_fields: missingIn(content),
    sources: r.sources.map((id) => cite(id)),
    review_status: "draft",
    created_at: t,
    updated_at: t,
  };
  s.complaints.push(draft);
  touch(inc);
  save(s);
  return draft;
}

export async function updateComplaint(incidentId: string, complaintId: string, body: UpdateComplaintRequest): Promise<ComplaintDraft> {
  await sleep(150);
  const s = load();
  findIncident(s, incidentId);
  const c = s.complaints.find((x) => x.id === complaintId && x.incident_id === incidentId) ?? fail("not_found", "Draft not found.", 404);
  if (body.draft_content !== undefined) {
    c.draft_content = body.draft_content;
    c.missing_fields = missingIn(body.draft_content);
    // Editing after review puts the draft back to "draft".
    if (body.review_status === undefined) c.review_status = "draft";
  }
  if (body.subject !== undefined) c.subject = body.subject;
  if (body.review_status !== undefined) c.review_status = body.review_status;
  c.updated_at = now();
  save(s);
  return c;
}

// ---------- Knowledge ----------

export async function listSources(q?: string): Promise<KnowledgeSource[]> {
  await sleep(150);
  const needle = (q ?? "").trim().toLowerCase();
  if (!needle) return MOCK_SOURCES;
  return MOCK_SOURCES.filter((s) =>
    [s.organization, s.title, s.excerpt ?? "", ...s.topic_tags].some((x) => x.toLowerCase().includes(needle)),
  );
}
