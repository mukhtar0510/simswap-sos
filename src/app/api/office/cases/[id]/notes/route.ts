import { parseJson } from "@/lib/server/incidents";
import { getOfficeCaseRow, loadOfficeCaseDetail, officeAudit, requireOfficeStaff } from "@/lib/server/office";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ok, withErrors, type IdParams } from "@/lib/server/respond";
import { createOfficeNoteSchema } from "@/lib/validation/office";

/** Adds an internal office note to a case. Note text is never copied into the audit summary. */
export const POST = withErrors(async (request, { params }: IdParams) => {
  const ctx = await requireOfficeStaff();
  await rateLimit(ctx.user.id, "office-write", LIMITS.officeWrite);
  const caseRow = await getOfficeCaseRow(ctx, (await params).id);
  const body = await parseJson(request, createOfficeNoteSchema);

  const { error } = await ctx.db.from("office_case_notes").insert({
    case_id: caseRow.id,
    office_id: ctx.office.id,
    body: body.body,
    author_staff_id: ctx.staff.id,
    author_name: ctx.staff.full_name,
  });
  if (error) throw error;

  await officeAudit(ctx, caseRow.id, "note_added", "Internal note added", {});
  return ok(await loadOfficeCaseDetail(ctx, caseRow.id));
});
