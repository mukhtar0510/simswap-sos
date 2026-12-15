import type { Profile } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { requireUser } from "@/lib/server/auth";
import { serviceDb } from "@/lib/server/db";
import { parseJson } from "@/lib/server/incidents";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ok, withErrors } from "@/lib/server/respond";
import { updateProfileSchema } from "@/lib/validation/api";
import type { User } from "@supabase/supabase-js";

const metaName = (u: User) => {
  const n = (u.user_metadata as { display_name?: unknown } | undefined)?.display_name;
  return typeof n === "string" && n.trim() ? n.trim().slice(0, 80) : null;
};

/** The email always comes from the verified auth user (profiles.email can lag behind an email change). */
const toProfile = (user: User, displayName: string | null): Profile => ({ id: user.id, display_name: displayName, email: user.email ?? null });

export const GET = withErrors(async () => {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  if (error) throw error;
  if (data) return ok(toProfile(user, (data as { display_name: string | null }).display_name));
  // Missing row (e.g. account created before the trigger existed): create it server-side.
  const display_name = metaName(user);
  const { error: upErr } = await serviceDb().from("profiles").upsert({ id: user.id, email: user.email ?? null, display_name }, { onConflict: "id" });
  if (upErr) throw upErr;
  return ok(toProfile(user, display_name));
});

export const PATCH = withErrors(async (request) => {
  const { user } = await requireUser();
  await rateLimit(user.id, "profile-update", LIMITS.profileUpdate);
  const { display_name } = await parseJson(request, updateProfileSchema);
  const db = serviceDb();
  const { error } = await db
    .from("profiles")
    .upsert({ id: user.id, email: user.email ?? null, display_name, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) throw error;
  // Keep the session's user_metadata (read by the UI header) in step. Best effort: profiles is the source of truth.
  const { error: metaErr } = await db.auth.admin.updateUserById(user.id, {
    user_metadata: { ...(user.user_metadata ?? {}), display_name },
  });
  if (metaErr) console.error("[profile] metadata sync failed:", metaErr.status ?? "unknown");
  await audit(user.id, "profile_updated", null, {});
  return ok(toProfile(user, display_name));
});
