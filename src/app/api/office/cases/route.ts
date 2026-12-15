import { parseJson } from "@/lib/server/incidents";
import {
  listOfficeCases,
  loadOfficeCaseDetail,
  officeAudit,
  requireOfficeStaff,
} from "@/lib/server/office";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ok, withErrors } from "@/lib/server/respond";
import { createOfficeCaseSchema } from "@/lib/validation/office";

/** Lists every case in the caller's office, newest activity first. */
export const GET = withErrors(async () => {
  const ctx = await requireOfficeStaff();
  return ok(await listOfficeCases(ctx));
});

/** Creates a case for the caller's office. Status starts at "new". */
export const POST = withErrors(async (request) => {
  const ctx = await requireOfficeStaff();
  await rateLimit(ctx.user.id, "office-case-create", LIMITS.officeCaseCreate);
  const body = await parseJson(request, createOfficeCaseSchema);
  const { data, error } = await ctx.db
    .from("office_cases")
    .insert({
      office_id: ctx.office.id,
      customer_name: body.customer_name,
      customer_phone: body.customer_phone,
      customer_email: body.customer_email,
      incident_type: body.incident_type,
      priority: body.priority,
      status: "new",
      summary: body.summary,
      evidence_summary: body.evidence_summary,
      created_by: ctx.staff.id,
    })
    .select("id")
    .single();
  if (error) throw error;
  const id = (data as { id: string }).id;
  await officeAudit(ctx, id, "case_created", "Case created at the office", {
    incident_type: body.incident_type,
    priority: body.priority,
  });
  return ok(await loadOfficeCaseDetail(ctx, id), 201);
});
