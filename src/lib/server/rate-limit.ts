import { ApiHttpError } from "./respond";

/**
 * Simple in-memory token bucket per (user, route).
 * LIMITATION: state lives in one server instance's memory. On serverless / multi-instance
 * deployments each instance has its own buckets, so limits are approximate. For production
 * use a shared store (e.g. Upstash Redis with @upstash/ratelimit) behind this same function.
 */
interface Bucket {
  tokens: number;
  updatedAt: number;
}
const buckets = new Map<string, Bucket>();

export interface RateLimitOptions {
  /** Burst size / max requests per window. */
  limit: number;
  /** Window over which the full burst is refilled. */
  windowMs: number;
}

export function rateLimit(userId: string, route: string, { limit, windowMs }: RateLimitOptions): void {
  const key = `${userId}:${route}`;
  const now = Date.now();
  const refillPerMs = limit / windowMs;
  const b = buckets.get(key) ?? { tokens: limit, updatedAt: now };
  b.tokens = Math.min(limit, b.tokens + (now - b.updatedAt) * refillPerMs);
  b.updatedAt = now;
  if (b.tokens < 1) {
    buckets.set(key, b);
    const retry = Math.ceil((1 - b.tokens) / refillPerMs / 1000);
    throw new ApiHttpError("rate_limited", "Too many requests. Please wait a moment and try again.", 429, retry);
  }
  b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now - v.updatedAt > windowMs) buckets.delete(k);
  }
}

export const LIMITS = {
  analyze: { limit: 5, windowMs: 10 * 60_000 },
  recoveryPlan: { limit: 5, windowMs: 10 * 60_000 },
  complaints: { limit: 8, windowMs: 10 * 60_000 },
  upload: { limit: 20, windowMs: 10 * 60_000 },
} satisfies Record<string, RateLimitOptions>;
