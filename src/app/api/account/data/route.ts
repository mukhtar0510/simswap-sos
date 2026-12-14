import { audit } from "@/lib/server/audit";
import { requireUser } from "@/lib/server/auth";
import { deleteIncidents, purgeUserFolder } from "@/lib/server/incidents";
import { ok, withErrors } from "@/lib/server/respond";

/** Deletes all of the signed-in user's incidents (and children) and every evidence file. The account itself is kept. */
export const DELETE = withErrors(async () => {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("incidents").select("id").eq("user_id", user.id);
  if (error) throw error;
  const ids = (data ?? []).map((r: { id: string }) => r.id);
  const deleted = await deleteIncidents(supabase, user.id, ids);
  await purgeUserFolder(supabase, user.id);
  await audit(supabase, user.id, "account_data_deleted", null, { incidents: deleted });
  return ok({ deleted_incidents: deleted });
});
