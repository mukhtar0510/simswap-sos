import { cookies } from "next/headers";
import { audit } from "@/lib/server/audit";
import { requireUser } from "@/lib/server/auth";
import { serviceDb } from "@/lib/server/db";
import { parseJson, purgeUserFolder } from "@/lib/server/incidents";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ok, withErrors } from "@/lib/server/respond";
import { deleteAccountSchema } from "@/lib/validation/api";

/**
 * Permanently deletes the account: evidence files, incidents (children cascade), profile, then the auth user.
 * Order matters: storage and rows first, so a failure part-way leaves a still-usable account the user can retry.
 * audit_events keeps a minimal row (see docs/SECURITY_AND_PRIVACY.md); it has no FK to the user or incident.
 */
export const DELETE = withErrors(async (request) => {
  const { supabase, user } = await requireUser();
  await rateLimit(user.id, "account-delete", LIMITS.accountDelete);
  await parseJson(request, deleteAccountSchema);
  const db = serviceDb();

  const files = await purgeUserFolder(user.id);
  const { data: removed, error: incErr } = await db.from("incidents").delete().eq("user_id", user.id).select("id");
  if (incErr) throw incErr;
  const { error: profErr } = await db.from("profiles").delete().eq("id", user.id);
  if (profErr) throw profErr;

  // Written BEFORE the user is deleted. Metadata is counts only.
  await audit(user.id, "account_deleted", null, { incidents: removed?.length ?? 0, files });

  const { error: delErr } = await db.auth.admin.deleteUser(user.id);
  if (delErr) throw delErr;

  // The session is now invalid. Clear it locally (ignore server-side errors) and drop any leftover auth cookies.
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    /* session already gone */
  }
  const store = await cookies();
  for (const c of store.getAll()) if (c.name.startsWith("sb-")) store.delete(c.name);
  return ok({ deleted: true as const });
});
