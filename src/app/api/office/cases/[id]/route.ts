import {
  canAssignOthers,
  canTransitionCaseStatus,
  needsSupervisorForStatus,
  officePriorityLabels,
  officeStatusLabels,
} from "@/lib/office/rules";
import { parseJson } from "@/lib/server/incidents";
import {
  OFFICE_COLS,
  buildOfficeCaseDetail,
  getOfficeCaseRow,
  loadOfficeCaseDetail,
  officeAudit,
  requireOfficeStaff,
  type OfficeCaseRow,
} from "@/lib/server/office";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ApiHttpError, ok, withErrors, type IdParams } from "@/lib/server/respond";
import { updateOfficeCaseSchema } from "@/lib/validation/office";

export const GET = withErrors(async (_request, { params }: IdParams) => {
  const ctx = await requireOfficeStaff();
  return ok(await loadOfficeCaseDetail(ctx, (await params).id));
});

/** Updates status and/or priority with a transition check and audit entries. */
export const PATCH = withErrors(async (request, { params }: IdParams) => {
  const ctx = await requireOfficeStaff();
  await rateLimit(ctx.user.id, "office-write", LIMITS.officeWrite);
  const caseRow = await getOfficeCaseRow(ctx, (await params).id);
  const body = await parseJson(request, updateOfficeCaseSchema);

  const patch: Record<string, unknown> = {};
  const audits: Array<{ action: string; summary: string; metadata: Record<string, string | number | boolean | null> }> = [];

  if (body.status !== undefined && body.status !== caseRow.status) {
    const to = body.status;
    if (!canTransitionCaseStatus(caseRow.status, to)) {
      throw new ApiHttpError(
        "conflict",
        `A case cannot move from "${officeStatusLabels[caseRow.status]}" to "${officeStatusLabels[to]}".`,
      );
    }
    if (needsSupervisorForStatus(caseRow.status, to) && !canAssignOthers(ctx.staff.role)) {
      throw new ApiHttpError("forbidden", "Only a supervisor or office admin can close or reopen this case.");
    }
    patch.status = to;
    patch.closed_at = to === "closed" ? new Date().toISOString() : null;
    if (to === "open" && (caseRow.status === "resolved" || caseRow.status === "closed")) patch.resolved_at = null;
    audits.push({
      action: "status_changed",
      summary: `Status changed from ${officeStatusLabels[caseRow.status]} to ${officeStatusLabels[to]}`,
      metadata: { from: caseRow.status, to },
    });
  }

  if (body.priority !== undefined && body.priority !== caseRow.priority) {
    patch.priority = body.priority;
    audits.push({
      action: "priority_changed",
      summary: `Priority changed from ${officePriorityLabels[caseRow.priority]} to ${officePriorityLabels[body.priority]}`,
      metadata: { from: caseRow.priority, to: body.priority },
    });
  }

  if (Object.keys(patch).length === 0) {
    return ok(await buildOfficeCaseDetail(ctx, caseRow));
  }

  const { data, error } = await ctx.db
    .from("office_cases")
    .update(patch)
    .eq("id", caseRow.id)
    .eq("office_id", ctx.office.id)
    .eq("status", caseRow.status)
    .select(OFFICE_COLS.case)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new ApiHttpError("conflict", "This case was changed by another request. Reload it and try again.");
  }
  for (const a of audits) await officeAudit(ctx, caseRow.id, a.action, a.summary, a.metadata);
  return ok(await buildOfficeCaseDetail(ctx, data as unknown as OfficeCaseRow));
});
