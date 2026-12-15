import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import { canTransition } from "@/lib/incidents/status";
import { uuidParam } from "@/lib/validation/api";
import type {
  ComplaintDraft,
  Evidence,
  ExtractedFact,
  IdentityDependency,
  Incident,
  IncidentDetail,
  IncidentStatus,
  RecoveryAction,
  TimelineEvent,
} from "@/types/domain";
import { serviceDb } from "./db";
import { ApiHttpError } from "./respond";

export const EVIDENCE_BUCKET = "evidence";

/** Explicit column lists: internal columns (user_id on children, storage_path, template_key) are never returned. */
export const COLS = {
  incident:
    "id,user_id,incident_type,status,confirmation_state,provider_name,occurred_at,occurred_at_uncertain,user_description,has_number_access,reference_number,summary,created_at,updated_at,closed_at",
  evidence:
    "id,incident_id,file_name,mime_type,size_bytes,description,event_at,extracted_text,extraction_status,extraction_confidence,provenance,created_at",
  fact: "id,incident_id,field,value,source_evidence_id,confidence,review_state,corrected_value",
  event: "id,incident_id,event_type,description,event_at,provenance,confidence,source_evidence_id,created_at",
  action:
    "id,incident_id,title,why_it_matters,prepare,priority,status,source,notes,completed_at,sort_order,created_at,updated_at",
  dependency: "id,incident_id,service_name,group,status,notes,created_at",
  complaint: "id,incident_id,recipient_type,subject,draft_content,missing_fields,sources,review_status,created_at,updated_at",
} as const;

export function parseId(value: string, what = "Resource"): string {
  const r = uuidParam.safeParse(value);
  if (!r.success) throw new ApiHttpError("not_found", `${what} not found.`);
  return r.data;
}

export async function parseJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiHttpError("validation_error", "Request body must be valid JSON.");
  }
  return schema.parse(body);
}

/** Loads an incident only if it belongs to the user (explicit check on top of RLS) or throws 404. */
export async function getOwnedIncident(supabase: SupabaseClient, userId: string, rawId: string): Promise<Incident> {
  const id = parseId(rawId, "Incident");
  const { data, error } = await supabase
    .from("incidents")
    .select(COLS.incident)
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Incident not found.");
  return data as unknown as Incident;
}

/**
 * Writes a status after validating the transition. All status writes go through here (service role;
 * `authenticated` cannot update incidents.status). Compare-and-swap on the current status so two
 * concurrent requests cannot both win a transition. Callers must have loaded `incident` via getOwnedIncident.
 */
export async function setIncidentStatus(
  incident: Pick<Incident, "id" | "status" | "user_id">,
  to: IncidentStatus,
): Promise<Incident> {
  if (!canTransition(incident.status, to)) {
    throw new ApiHttpError("conflict", `An incident cannot move from "${incident.status}" to "${to}".`);
  }
  const patch: Record<string, unknown> = { status: to };
  if (to === "closed") patch.closed_at = new Date().toISOString();
  else if (incident.status === "closed") patch.closed_at = null;
  const { data, error } = await serviceDb()
    .from("incidents")
    .update(patch)
    .eq("id", incident.id)
    .eq("user_id", incident.user_id)
    .eq("status", incident.status)
    .select(COLS.incident)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("conflict", "This incident was changed by another request. Please reload and try again.");
  return data as unknown as Incident;
}

export async function loadDetail(supabase: SupabaseClient, incident: Incident): Promise<IncidentDetail> {
  const q = (table: string, cols: string, order: string, asc = true) =>
    supabase.from(table).select(cols).eq("incident_id", incident.id).order(order, { ascending: asc });
  const [evidence, facts, timeline, actions, deps, complaints] = await Promise.all([
    q("evidence", COLS.evidence, "created_at"),
    q("extracted_facts", COLS.fact, "created_at"),
    q("incident_events", COLS.event, "event_at", true),
    q("recovery_actions", COLS.action, "sort_order"),
    q("identity_dependencies", COLS.dependency, "created_at"),
    q("complaint_drafts", COLS.complaint, "created_at", false),
  ]);
  for (const r of [evidence, facts, timeline, actions, deps, complaints]) if (r.error) throw r.error;
  return {
    incident,
    evidence: (evidence.data ?? []) as unknown as Evidence[],
    facts: (facts.data ?? []) as unknown as ExtractedFact[],
    timeline: (timeline.data ?? []) as unknown as TimelineEvent[],
    actions: (actions.data ?? []) as unknown as RecoveryAction[],
    dependencies: (deps.data ?? []) as unknown as IdentityDependency[],
    complaints: (complaints.data ?? []) as unknown as ComplaintDraft[],
  };
}

/** Removes evidence files for the given storage paths (batched, service role). */
export async function removeStorageObjects(paths: string[]): Promise<void> {
  const clean = paths.filter(Boolean);
  const bucket = serviceDb().storage.from(EVIDENCE_BUCKET);
  for (let i = 0; i < clean.length; i += 100) {
    const { error } = await bucket.remove(clean.slice(i, i + 100));
    if (error) throw error;
  }
}

/** Deletes incidents (children cascade) and their storage objects. Storage first so no orphan files remain on failure. */
export async function deleteIncidents(userId: string, incidentIds: string[]): Promise<number> {
  if (incidentIds.length === 0) return 0;
  const db = serviceDb();
  const { data: files, error: fErr } = await db
    .from("evidence")
    .select("storage_path")
    .eq("user_id", userId)
    .in("incident_id", incidentIds)
    .not("storage_path", "is", null);
  if (fErr) throw fErr;
  await removeStorageObjects((files ?? []).map((f: { storage_path: string | null }) => f.storage_path ?? ""));
  const { error } = await db.from("incidents").delete().eq("user_id", userId).in("id", incidentIds);
  if (error) throw error;
  return incidentIds.length;
}

/** Lists every object path under `prefix`, recursively and paged (folders have a null id). */
async function listObjectPaths(prefix: string, depth = 0): Promise<string[]> {
  if (depth > 4) return [];
  const bucket = serviceDb().storage.from(EVIDENCE_BUCKET);
  const out: string[] = [];
  const PAGE = 100;
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await bucket.list(prefix, { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    const entries = data ?? [];
    for (const e of entries) {
      const path = `${prefix}/${e.name}`;
      if (e.id === null) out.push(...(await listObjectPaths(path, depth + 1)));
      else out.push(path);
    }
    if (entries.length < PAGE) break;
  }
  return out;
}

/** Removes every object under `${userId}/` (including orphans), recursively. Returns how many were removed. */
export async function purgeUserFolder(userId: string): Promise<number> {
  const paths = await listObjectPaths(userId);
  await removeStorageObjects(paths);
  return paths.length;
}
