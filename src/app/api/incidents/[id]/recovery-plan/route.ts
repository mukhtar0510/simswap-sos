import { generateRecoveryPlan } from "@/lib/ai";
import type { RecoveryPlanOutput } from "@/lib/ai/schemas";
import { mergeRecoveryPlan } from "@/lib/incidents/recovery-merge";
import { getRecoveryTemplates } from "@/lib/incidents/recovery-templates";
import { retrieveSources, termsForIncident } from "@/lib/knowledge/retrieve";
import { audit } from "@/lib/server/audit";
import { loadAiInputs, toContext } from "@/lib/server/ai-context";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, setIncidentStatus } from "@/lib/server/incidents";
import { LIMITS, rateLimitAi } from "@/lib/server/rate-limit";
import { ok, withErrors, type IdParams } from "@/lib/server/respond";
import { AiError } from "@/lib/ai/errors";
import type { RecoveryAction } from "@/types/domain";

export const maxDuration = 60;

export const POST = withErrors(async (_req, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  await rateLimitAi(user.id, "recovery-plan", LIMITS.recoveryPlan);
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);

  const templates = getRecoveryTemplates(incident.incident_type);
  const [{ citations, passages }, inputs] = await Promise.all([
    retrieveSources(supabase, termsForIncident(incident.incident_type, incident.provider_name)),
    loadAiInputs(supabase, incident.id),
  ]);

  // The deterministic baseline is always valid; if the AI fails we still return the templates (general guidance).
  let ai: RecoveryPlanOutput | null = null;
  let aiFallback = false;
  try {
    ai = await generateRecoveryPlan({
      incident: toContext(incident),
      facts: inputs.facts,
      dependencies: inputs.dependencies,
      templates: templates.map(({ key, title, why_it_matters, prepare, priority }) => ({ key, title, why_it_matters, prepare, priority })),
      passages,
    });
  } catch (err) {
    if (!(err instanceof AiError)) throw err;
    aiFallback = true;
  }
  const planned = mergeRecoveryPlan(templates, ai, citations, new Map(passages.map((p) => [p.source_id, p.text])));

  const { data: existing, error: exErr } = await supabase
    .from("recovery_actions")
    .select("id,status,notes,template_key,sort_order")
    .eq("incident_id", incident.id);
  if (exErr) throw exErr;
  const rows = (existing ?? []) as Array<{ id: string; status: string; notes: string | null; template_key: string | null; sort_order: number }>;
  const kept = rows.filter((r) => r.status !== "not_started" || r.notes);
  const replaceIds = rows.filter((r) => r.status === "not_started" && !r.notes).map((r) => r.id);
  const keptKeys = new Set(kept.map((k) => k.template_key).filter(Boolean));
  const base = kept.reduce((m, k) => Math.max(m, k.sort_order), -1) + 1;

  const fresh = planned.filter((p) => !keptKeys.has(p.template_key));
  if (fresh.length) {
    const { error } = await serviceDb().from("recovery_actions").insert(
      fresh.map((p, i) => ({
        incident_id: incident.id,
        user_id: user.id,
        template_key: p.template_key,
        title: p.title,
        why_it_matters: p.why_it_matters,
        prepare: p.prepare,
        priority: p.priority,
        status: "not_started",
        source: p.source,
        official_source_id: p.source?.source_id ?? null,
        sort_order: base + i,
      })),
    );
    if (error) throw error;
  }
  if (replaceIds.length) {
    const { error } = await serviceDb().from("recovery_actions").delete().eq("user_id", user.id).eq("incident_id", incident.id).in("id", replaceIds);
    if (error) throw error;
  }
  if (incident.status === "submitted") await setIncidentStatus(incident, "action_required");
  await audit(user.id, "recovery_plan_generated", incident.id, { actions: fresh.length, sources: citations.length, ai_fallback: aiFallback });

  const { data, error } = await supabase.from("recovery_actions").select(COLS.action).eq("incident_id", incident.id).order("sort_order");
  if (error) throw error;
  return ok((data ?? []) as unknown as RecoveryAction[]);
});
