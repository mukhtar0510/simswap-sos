import type { ExtractedFact } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseId, parseJson } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";
import { reviewFactSchema } from "@/lib/validation/api";

type Ctx = { params: Promise<{ id: string; factId: string }> };

export const PATCH = withErrors(async (request, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const factId = parseId(p.factId, "Fact");
  const body = await parseJson(request, reviewFactSchema);

  const { data, error } = await serviceDb()
    .from("extracted_facts")
    .update({
      review_state: body.review_state,
      corrected_value: body.review_state === "corrected" ? body.corrected_value : null,
    })
    .eq("id", factId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .select(COLS.fact)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Fact not found.");
  const fact = data as unknown as ExtractedFact;

  // A user-reviewed value may fill an EMPTY incident field. It never overwrites, and never touches type/confirmation.
  if (fact.review_state === "accepted" || fact.review_state === "corrected") {
    const value = fact.review_state === "corrected" ? fact.corrected_value : fact.value;
    const column = fact.field === "provider_name" ? "provider_name" : fact.field === "reference_number" ? "reference_number" : null;
    if (column && value && incident[column] == null) {
      await serviceDb().from("incidents").update({ [column]: value.slice(0, 120) }).eq("id", incident.id).eq("user_id", user.id);
    }
  }
  await audit(user.id, "fact_reviewed", incident.id, { review_state: body.review_state });
  return ok(fact);
});
