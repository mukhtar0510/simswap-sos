import "server-only";
import { hasServiceDb, serviceDb } from "./db";
import { ApiHttpError } from "./respond";

/**
 * Rate limits, all configured here.
 * Production path: fixed-window counters in Postgres via public.hit_rate_limit() (shared across instances).
 * Fallback (no SUPABASE_SERVICE_ROLE_KEY, i.e. local dev, or the RPC failing): per-instance in-memory
 * fixed windows, so limits are approximate there.
 */
export interface RateLimitOptions {
  /** Max requests per window. */
  limit: number;
  /** Window length. Windows are aligned to the Unix epoch. */
  windowMs: number;
}

export const LIMITS = {
  analyze: { limit: 5, windowMs: 10 * 60_000 },
  recoveryPlan: { limit: 5, windowMs: 10 * 60_000 },
  complaints: { limit: 8, windowMs: 10 * 60_000 },
  upload: { limit: 20, windowMs: 10 * 60_000 },
  profileUpdate: { limit: 20, windowMs: 10 * 60_000 },
  accountDelete: { limit: 3, windowMs: 60 * 60_000 },
  /** Per-user cap on AI-backed requests (analyze + recovery plan + complaint drafts) per day. */
  aiDaily: { limit: 50, windowMs: 24 * 60 * 60_000 },
  /** Office portal limits (keyed by the staff member's auth user id). */
  officeWrite: { limit: 120, windowMs: 10 * 60_000 },
  officeMessage: { limit: 60, windowMs: 10 * 60_000 },
  officeCaseCreate: { limit: 30, windowMs: 10 * 60_000 },
} satisfies Record<string, RateLimitOptions>;

const memory = new Map<string, { windowStart: number; count: number }>();
let warned = false;

function hitMemory(key: string, { limit, windowMs }: RateLimitOptions, now: number): boolean {
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const cur = memory.get(key);
  const entry = cur && cur.windowStart === windowStart ? cur : { windowStart, count: 0 };
  entry.count += 1;
  memory.set(key, entry);
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.windowStart < now - 2 * windowMs) memory.delete(k);
  }
  return entry.count <= limit;
}

async function hit(userId: string, bucket: string, opts: RateLimitOptions, now: number): Promise<boolean> {
  if (hasServiceDb()) {
    const { data, error } = await serviceDb().rpc("hit_rate_limit", {
      p_user: userId,
      p_bucket: bucket,
      p_window_seconds: Math.round(opts.windowMs / 1000),
      p_max: opts.limit,
    });
    if (!error && typeof data === "boolean") return data;
    console.error("[rate-limit] rpc failed, using in-memory fallback:", error?.code ?? "unknown");
  } else if (!warned) {
    warned = true;
    console.warn("[rate-limit] SUPABASE_SERVICE_ROLE_KEY missing: using per-instance in-memory limits");
  }
  return hitMemory(`${userId}:${bucket}`, opts, now);
}

/** Throws ApiHttpError 429 (with Retry-After) when the user is over the limit for this bucket. */
export async function rateLimit(userId: string, bucket: string, opts: RateLimitOptions): Promise<void> {
  const now = Date.now();
  if (await hit(userId, bucket, opts, now)) return;
  const retry = Math.max(1, Math.ceil((opts.windowMs - (now % opts.windowMs)) / 1000));
  throw new ApiHttpError("rate_limited", "Too many requests. Please wait a moment and try again.", 429, retry);
}

/** Route limit plus the shared daily AI quota. Call before any Gemini-backed work. */
export async function rateLimitAi(userId: string, bucket: string, opts: RateLimitOptions): Promise<void> {
  await rateLimit(userId, bucket, opts);
  try {
    await rateLimit(userId, "ai-daily", LIMITS.aiDaily);
  } catch (e) {
    if (e instanceof ApiHttpError && e.code === "rate_limited") {
      throw new ApiHttpError("rate_limited", "You have reached today's limit for AI-assisted actions. Please try again tomorrow.", 429, e.retryAfterSec);
    }
    throw e;
  }
}
