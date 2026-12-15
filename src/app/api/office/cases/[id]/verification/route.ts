import {
  canAssignOthers,
  confirmationForDecision,
  isConclusiveDecision,
  officeDecisionLabels,
  officeStatusLabels,
} from "@/lib/office/rules";
import { parseJson } from "@/lib/server/incidents";
import { getOfficeCaseRow, loadOfficeCaseDetail, officeAudit, requireOfficeStaff } from "@/lib/server/office";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ApiHttpError, ok, withErrors, type IdParams } from "@/lib/server/respond";
import type { OfficeCaseStatus } from "@/types/office";
import { recordOfficeVerificationSchema } from "@/lib/validation/office";

/**
 * Records the provider verification checklist and outcome for a case.
 * Conclusive decisions require the NIN and biometric checks and resolve the case.
 * "Unable to verify" records the checks/note without resolving; if a conclusive decision was
 * already recorded, only a supervisor or office admin can change it.
 */
export const POST = withErrors(async (request, { params }: IdParams) => {
  const ctx = await requireOfficeStaff();
  await rateLimit(ctx.user.id, "office-write", LIMITS.officeWrite);
  const caseRow = await getOfficeCaseRow(ctx, (await params).id);
  const body = await parseJson(request, recordOfficeVerificationSchema);

  if (caseRow.status === "closed") {
    throw new ApiHttpError("conflict", "Reopen the case before recording a verification.");
  }
  const conclusive = isConclusiveDecision(body.decision);
  if (conclusive && !(body.checked_nin && body.checked_biometrics)) {
    throw new ApiHttpError(
      "validation_error",
      "Complete the NIN and biometric checks before recording this decision.",
    );
  }
  const existingConclusive = isConclusiveDecision(caseRow.verification_decision);
  if (existingConclusive && !canAssignOthers(ctx.staff.role)) {
    throw new ApiHttpError("forbidden", "Only a supervisor or office admin can change a recorded verification decision.");
  }

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    verification_decision: body.decision,
    verification_checked_nin: body.checked_nin,
    verification_checked_biometrics: body.checked_biometrics,
    verification_checked_form: body.checked_form,
    verification_checked_proxy: body.checked_proxy,
    verification_note: body.note,
    verified_by: ctx.staff.id,
    verified_at: now,
  };

  let newStatus: OfficeCaseStatus = caseRow.status;
  if (conclusive) {
    newStatus = "resolved";
    patch.status = "resolved";
    patch.resolved_at = now;
    patch.closed_at = null;
    patch.customer_confirmation_state = confirmationForDecision(body.decision);
  } else {
    if (caseRow.status === "resolved") {
      newStatus = "open";
      patch.status = "open";
      patch.resolved_at = null;
      patch.closed_at = null;
    }
    patch.customer_confirmation_state = "unconfirmed";
  }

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

  await officeAudit(
    ctx,
    caseRow.id,
    existingConclusive ? "verification_updated" : "verification_recorded",
    `Verification recorded: ${officeDecisionLabels[body.decision]}`,
    { decision: body.decision, nin: body.checked_nin, biometrics: body.checked_biometrics },
  );
  if (newStatus !== caseRow.status) {
    await officeAudit(
      ctx,
      caseRow.id,
      "status_changed",
      `Status changed from ${officeStatusLabels[caseRow.status]} to ${officeStatusLabels[newStatus]}`,
      { from: caseRow.status, to: newStatus },
    );
  }
  return ok(await loadOfficeCaseDetail(ctx, caseRow.id));
});
