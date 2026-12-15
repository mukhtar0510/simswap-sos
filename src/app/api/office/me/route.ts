import { officeMe, requireOfficeStaff } from "@/lib/server/office";
import { ok, withErrors } from "@/lib/server/respond";

/** Returns the signed-in staff member and their office. */
export const GET = withErrors(async () => {
  const ctx = await requireOfficeStaff();
  return ok(officeMe(ctx));
});
