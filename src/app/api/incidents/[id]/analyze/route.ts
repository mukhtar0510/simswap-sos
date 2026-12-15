import { aiModelId, extractEvidence, summarizeIncident } from "@/lib/ai";
import type { ExtractionOutput } from "@/lib/ai/schemas";
import { redactSensitive } from "@/lib/validation/sensitive";
import { audit } from "@/lib/server/audit";
import { loadAiInputs, normaliseDate, toContext } from "@/lib/server/ai-context";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { sniffMime } from "@/lib/server/files";
import { EVIDENCE_BUCKET, getOwnedIncident, loadDetail, setIncidentStatus } from "@/lib/server/incidents";
import { LIMITS, rateLimitAi } from "@/lib/server/rate-limit";
import { ApiHttpError, ok, withErrors, type IdParams } from "@/lib/server/respond";
import type { Confidence, IncidentSummary } from "@/types/domain";

export const maxDuration = 60;
const STALE_ANALYSIS_MS = 5 * 60_000;
// Stop starting new extraction batches after this, so the summary still fits inside maxDuration
// and the catch block can record failed_analysis instead of the platform killing the function.
const EXTRACTION_BUDGET_MS = 30_000;
const CONCURRENCY = 3;
const clean = (s: string) => redactSensitive(s).text;

interface EvRow {
  id: string;
  file_name: string | null;
  mime_type: string | null;
  description: string;
  storage_path: string | null;
}
interface EvResult {
  ev: EvRow;
  out?: ExtractionOutput;
  text?: string | null;
  error?: unknown;
}

export const POST = withErrors(async (_req, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  await rateLimitAi(user.id, "analyze", LIMITS.analyze);
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);

  if (incident.status === "analyzing" && Date.now() - Date.parse(incident.updated_at) < STALE_ANALYSIS_MS) {
    throw new ApiHttpError("conflict", "Analysis is already running for this incident.");
  }
  // Return a case the user was already working on to its own status afterwards.
  const resumeStatus = incident.status === "in_progress" || incident.status === "awaiting_response" ? incident.status : "action_required";
  const startedAt = Date.now();
  const working = await setIncidentStatus(incident, "analyzing");
  await audit(user.id, "analysis_started", incident.id, {});

  try {
    const { data: evRows, error: evErr } = await supabase
      .from("evidence")
      .select("id,file_name,mime_type,description,storage_path")
      .eq("incident_id", incident.id)
      .order("created_at");
    if (evErr) throw evErr;
    const evidence = (evRows ?? []) as EvRow[];
    const ctx = toContext(working);

    // 1. Extraction per evidence item (bounded concurrency).
    const results: EvResult[] = [];
    for (let i = 0; i < evidence.length; i += CONCURRENCY) {
      const batch = evidence.slice(i, i + CONCURRENCY);
      if (Date.now() - startedAt > EXTRACTION_BUDGET_MS) {
        results.push(...batch.map((ev): EvResult => ({ ev, error: new Error("extraction time budget exceeded") })));
        continue;
      }
      results.push(
        ...(await Promise.all(
          batch.map(async (ev): Promise<EvResult> => {
            try {
              let bytes: Uint8Array | null = null;
              let text: string | null = ev.storage_path ? null : ev.description;
              if (ev.storage_path) {
                const { data: blob, error } = await supabase.storage.from(EVIDENCE_BUCKET).download(ev.storage_path);
                if (error || !blob) throw error ?? new Error("download failed");
                const buf = new Uint8Array(await blob.arrayBuffer());
                // Never trust the stored mime_type alone: re-sniff the bytes and skip mismatches.
                if (sniffMime(buf) !== ev.mime_type) throw new Error("stored file does not match its recorded type");
                if (ev.mime_type === "text/plain") text = new TextDecoder().decode(buf);
                else bytes = buf;
              }
              const out = await extractEvidence({
                evidenceId: ev.id,
                fileName: ev.file_name,
                mimeType: ev.mime_type,
                description: ev.description,
                text,
                bytes,
                incident: ctx,
              });
              return { ev, out, text: ev.mime_type === "text/plain" ? text : null };
            } catch (error) {
              return { ev, error };
            }
          }),
        )),
      );
    }
    const failed = results.filter((r) => r.error);
    if (evidence.length > 0 && failed.length === results.length) throw failed[0].error;

    // 2. Persist (service role; all rows explicitly scoped to this user and incident): replace pending facts and
    // previously extracted timeline events (idempotent re-analysis).
    const db = serviceDb();
    const { error: dfErr } = await db.from("extracted_facts").delete().eq("incident_id", incident.id).eq("user_id", user.id).eq("review_state", "pending");
    if (dfErr) throw dfErr;
    const { error: deErr } = await db.from("incident_events").delete().eq("incident_id", incident.id).eq("user_id", user.id).eq("provenance", "extracted");
    if (deErr) throw deErr;
    const { data: kept } = await supabase.from("extracted_facts").select("field,value,source_evidence_id").eq("incident_id", incident.id);
    const keys = new Set((kept ?? []).map((f: { field: string; value: string; source_evidence_id: string | null }) => `${f.field}|${f.value.toLowerCase()}|${f.source_evidence_id}`));

    const factRows: Record<string, unknown>[] = [];
    const eventRows: Record<string, unknown>[] = [];
    for (const r of results) {
      if (!r.out) continue;
      for (const f of r.out.facts) {
        const value = clean(f.value);
        const key = `${f.field}|${value.toLowerCase()}|${r.ev.id}`;
        if (keys.has(key)) continue;
        keys.add(key);
        factRows.push({ incident_id: incident.id, user_id: user.id, field: f.field, value, source_evidence_id: r.ev.id, confidence: f.confidence, review_state: "pending" });
      }
      for (const e of r.out.timeline_events) {
        eventRows.push({
          incident_id: incident.id,
          user_id: user.id,
          event_type: e.event_type ?? "other",
          description: clean(e.description),
          event_at: normaliseDate(e.event_at),
          provenance: "extracted",
          confidence: e.confidence,
          source_evidence_id: r.ev.id,
        });
      }
    }
    if (factRows.length) {
      const { error } = await db.from("extracted_facts").insert(factRows);
      if (error) throw error;
    }
    if (eventRows.length) {
      const { error } = await db.from("incident_events").insert(eventRows);
      if (error) throw error;
    }
    const order: Confidence[] = ["low", "medium", "high"];
    for (const r of results) {
      if (!r.out) {
        await db.from("evidence").update({ extraction_status: "failed" }).eq("id", r.ev.id).eq("incident_id", incident.id).eq("user_id", user.id);
        continue;
      }
      const lowest = r.out.facts.map((f) => f.confidence).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] ?? "low";
      const extractedText = r.out.extracted_text ? clean(r.out.extracted_text) : r.text ? clean(r.text).slice(0, 8000) : null;
      await db
        .from("evidence")
        .update({
          extraction_status: "needs_review",
          extraction_confidence: lowest,
          extracted_text: extractedText,
          ...(r.ev.storage_path ? { provenance: "extracted" } : {}),
        })
        .eq("id", r.ev.id)
        .eq("incident_id", incident.id)
        .eq("user_id", user.id);
    }

    // 3. Summary from the stored (non-rejected) facts and timeline.
    const inputs = await loadAiInputs(supabase, incident.id);
    const { data: evNow } = await supabase.from("evidence").select("description,file_name,extraction_status").eq("incident_id", incident.id);
    const s = await summarizeIncident({
      incident: ctx,
      facts: inputs.facts,
      timeline: inputs.timeline,
      evidence: (evNow ?? []) as Array<{ description: string; file_name: string | null; extraction_status: string }>,
      completed_actions: inputs.completedActions,
    });
    const warnings = s.warnings.map(clean);
    if (s.incident_type_suggestion && s.incident_type_suggestion !== working.incident_type) {
      warnings.push(`The analysis suggests this may be "${s.incident_type_suggestion}". This is only a suggestion; only you can change the incident type.`);
    }
    if (failed.length > 0) warnings.push(`${failed.length} evidence item(s) could not be analysed. You can try again.`);
    const summary: IncidentSummary = {
      reported: s.reported.map(clean),
      evidence_available: s.evidence_available.map(clean),
      uncertain: s.uncertain.map(clean),
      done: s.done.map(clean),
      missing: s.missing.map(clean),
      warnings,
      model: aiModelId(),
      generated_at: new Date().toISOString(),
    };
    const { error: sumErr } = await db.from("incidents").update({ summary }).eq("id", incident.id).eq("user_id", user.id);
    if (sumErr) throw sumErr;

    const done = await setIncidentStatus({ ...working, status: "analyzing" }, resumeStatus);
    await audit(user.id, "analysis_completed", incident.id, { evidence: evidence.length, facts: factRows.length, failed: failed.length });
    return ok(await loadDetail(supabase, done));
  } catch (err) {
    try {
      await setIncidentStatus({ ...working, status: "analyzing" }, "failed_analysis");
    } catch {
      /* keep original error */
    }
    await audit(user.id, "analysis_failed", incident.id, { error: (err as { code?: string })?.code ?? "internal" });
    throw err;
  }
});
