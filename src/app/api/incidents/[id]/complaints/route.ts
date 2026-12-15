import { draftComplaint } from "@/lib/ai";
import { retrieveSources, termsForIncident } from "@/lib/knowledge/retrieve";
import { redactSensitive } from "@/lib/validation/sensitive";
import { createComplaintSchema } from "@/lib/validation/api";
import { audit } from "@/lib/server/audit";
import { loadAiInputs, toContext } from "@/lib/server/ai-context";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseJson } from "@/lib/server/incidents";
import { LIMITS, rateLimitAi } from "@/lib/server/rate-limit";
import { ok, withErrors, type IdParams } from "@/lib/server/respond";
import type { ComplaintDraft } from "@/types/domain";

export const maxDuration = 60;
const clean = (s: string) => redactSensitive(s).text;

export const POST = withErrors(async (request, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  await rateLimitAi(user.id, "complaints", LIMITS.complaints);
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);
  const { recipient_type } = await parseJson(request, createComplaintSchema);

  const extra = recipient_type === "regulator" ? ["regulator", "escalation"] : recipient_type === "bank" ? ["bank"] : [];
  const [{ citations, passages }, inputs] = await Promise.all([
    retrieveSources(supabase, termsForIncident(incident.incident_type, incident.provider_name, extra), 4),
    loadAiInputs(supabase, incident.id),
  ]);
  const out = await draftComplaint({
    recipient_type,
    incident: toContext(incident),
    facts: inputs.facts,
    timeline: inputs.timeline,
    dependencies: inputs.dependencies,
    completed_actions: inputs.completedActions,
    passages,
  });

  const sources = out.source_ids.map((id) => citations.find((c) => c.source_id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const { data, error } = await serviceDb()
    .from("complaint_drafts")
    .insert({
      incident_id: incident.id,
      user_id: user.id,
      recipient_type,
      subject: clean(out.subject),
      draft_content: clean(out.body),
      missing_fields: out.missing_fields.map(clean),
      sources,
      review_status: "draft",
    })
    .select(COLS.complaint)
    .single();
  if (error) throw error;
  await audit(user.id, "complaint_drafted", incident.id, { recipient_type });
  return ok(data as unknown as ComplaintDraft, 201);
});
