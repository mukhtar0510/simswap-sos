import { canAssignOthers } from "@/lib/office/rules";
import { parseJson } from "@/lib/server/incidents";
import {
  getOfficeCaseRow,
  getOfficeStaffDirectory,
  loadOfficeCaseDetail,
  officeAudit,
  requireOfficeStaff,
} from "@/lib/server/office";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ApiHttpError, ok, withErrors, type IdParams } from "@/lib/server/respond";
import type { OfficeRole } from "@/types/office";
import { assignOfficeCaseSchema } from "@/lib/validation/office";

/**
 * Assigns or unassigns a case within the caller's office.
 * Agents can claim an unassigned case or release their own case; supervisors and office admins
 * can assign to any active staff member in their office.
 */
function cannotEditOthers(role: OfficeRole, assigneeId: string | null, staffId: string): boolean {
  return !canAssignOthers(role) && assigneeId !== null && assigneeId !== staffId;
}

export const POST = withErrors(async (request, { params }: IdParams) => {
  const ctx = await requireOfficeStaff();
  await rateLimit(ctx.user.id, "office-write", LIMITS.officeWrite);
  const caseRow = await getOfficeCaseRow(ctx, (await params).id);
  const body = await parseJson(request, assignOfficeCaseSchema);
  const targetId = body.assignee_id;

  if (cannotEditOthers(ctx.staff.role, caseRow.assignee_id, ctx.staff.id)) {
    throw new ApiHttpError("forbidden", "Only a supervisor or office admin can reassign another staff member's case.");
  }

  if (targetId === caseRow.assignee_id) {
    return ok(await loadOfficeCaseDetail(ctx, caseRow.id));
  }

  let targetName: string | null = null;
  if (targetId !== null) {
    const isSelf = targetId === ctx.staff.id;
    if (!isSelf && !canAssignOthers(ctx.staff.role)) {
      throw new ApiHttpError("forbidden", "Only a supervisor or office admin can assign a case to another staff member.");
    }
    if (isSelf) {
      targetName = ctx.staff.full_name;
    } else {
      const directory = await getOfficeStaffDirectory(ctx.db, ctx.office.id);
      const target = directory.find((s) => s.id === targetId);
      if (!target) throw new ApiHttpError("validation_error", "Choose an active staff member in this office.");
      targetName = target.full_name;
    }
  } else {
    if (!canAssignOthers(ctx.staff.role) && caseRow.assignee_id !== ctx.staff.id) {
      throw new ApiHttpError("forbidden", "You can only release a case that is assigned to you.");
    }
  }

  const patch: Record<string, unknown> = { assignee_id: targetId };
  const autoOpened = targetId !== null && caseRow.status === "new";
  if (autoOpened) patch.status = "open";

  const { data, error } = await ctx.db
    .from("office_cases")
    .update(patch)
    .eq("id", caseRow.id)
    .eq("office_id", ctx.office.id)
    .eq("status", caseRow.status)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new ApiHttpError("conflict", "This case was changed by another request. Reload it and try again.");
  }

  if (targetId !== null) {
    await officeAudit(ctx, caseRow.id, "case_assigned", `Case assigned to ${targetName}`, { assignee_id: targetId });
  } else {
    await officeAudit(ctx, caseRow.id, "case_unassigned", "Case unassigned", {});
  }
  if (autoOpened) {
    await officeAudit(ctx, caseRow.id, "status_changed", "Status changed from New to Open (on assignment)", {
      from: "new",
      to: "open",
    });
  }
  return ok(await loadOfficeCaseDetail(ctx, caseRow.id));
});
