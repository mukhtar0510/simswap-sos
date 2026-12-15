import { getOfficeStaffDirectory, requireOfficeStaff } from "@/lib/server/office";
import { ok, withErrors } from "@/lib/server/respond";

/** Active staff in the caller's office, for case assignment. */
export const GET = withErrors(async () => {
  const ctx = await requireOfficeStaff();
  return ok(await getOfficeStaffDirectory(ctx.db, ctx.office.id));
});
