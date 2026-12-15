import { officeChannelLabels, officeStatusLabels } from "@/lib/office/rules";
import { parseJson } from "@/lib/server/incidents";
import {
  getOfficeCaseRow,
  loadOfficeCaseDetail,
  officeAudit,
  requireOfficeStaff,
} from "@/lib/server/office";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ok, withErrors, type IdParams } from "@/lib/server/respond";
import type { OfficeCaseStatus } from "@/types/office";
import { createOfficeMessageSchema } from "@/lib/validation/office";

/**
 * Logs a customer message that staff sent or received through an official channel.
 * This portal does not send email or SMS itself.
 */
export const POST = withErrors(async (request, { params }: IdParams) => {
  const ctx = await requireOfficeStaff();
  await rateLimit(ctx.user.id, "office-message", LIMITS.officeMessage);
  const caseRow = await getOfficeCaseRow(ctx, (await params).id);
  const body = await parseJson(request, createOfficeMessageSchema);

  const { error } = await ctx.db.from("office_case_messages").insert({
    case_id: caseRow.id,
    office_id: ctx.office.id,
    direction: body.direction,
    channel: body.channel,
    subject: body.subject,
    body: body.body,
    author_staff_id: ctx.staff.id,
    author_name: ctx.staff.full_name,
  });
  if (error) throw error;

  const channel = officeChannelLabels[body.channel].toLowerCase();
  await officeAudit(
    ctx,
    caseRow.id,
    "message_logged",
    body.direction === "outbound" ? `Outbound ${channel} message logged` : `Inbound ${channel} message logged`,
    { direction: body.direction, channel: body.channel },
  );

  let newStatus: OfficeCaseStatus | null = null;
  if (body.direction === "outbound" && body.await_reply && (caseRow.status === "new" || caseRow.status === "open")) {
    newStatus = "waiting_customer";
  } else if (body.direction === "inbound" && caseRow.status === "waiting_customer") {
    newStatus = "open";
  }

  if (newStatus) {
    const { data: updated, error: updateError } = await ctx.db
      .from("office_cases")
      .update({ status: newStatus })
      .eq("id", caseRow.id)
      .eq("office_id", ctx.office.id)
      .eq("status", caseRow.status)
      .select("id")
      .maybeSingle();
    if (updateError) throw updateError;
    if (updated) {
      await officeAudit(
        ctx,
        caseRow.id,
        "status_changed",
        `Status changed from ${officeStatusLabels[caseRow.status]} to ${officeStatusLabels[newStatus]}`,
        { from: caseRow.status, to: newStatus },
      );
    }
  }

  return ok(await loadOfficeCaseDetail(ctx, caseRow.id));
});
