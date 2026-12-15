import { ZodError } from "zod";
import type { ApiErrorCode } from "@/types/api";
import { AiError } from "@/lib/ai/errors";

const STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  validation_error: 400,
  rate_limited: 429,
  ai_unavailable: 503,
  ai_timeout: 504,
  ai_invalid_output: 502,
  upload_rejected: 400,
  conflict: 409,
  internal_error: 500,
};

/** Error with a safe, user-facing message. Only these messages ever reach the client. */
export class ApiHttpError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status: number = STATUS[code],
    public retryAfterSec?: number,
  ) {
    super(message);
    this.name = "ApiHttpError";
  }
}

export function ok<T>(data: T, status = 200): Response {
  return Response.json({ data }, { status });
}

export function fail(code: ApiErrorCode, message: string, status: number = STATUS[code], headers?: HeadersInit): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

const AI_MESSAGES: Record<AiError["code"], string> = {
  ai_unavailable: "The AI service is unavailable right now. Your data was not changed unexpectedly; please try again later.",
  ai_timeout: "The AI service took too long to respond. Please try again.",
  ai_invalid_output: "The AI service returned an answer we could not safely use. Please try again.",
  rate_limited: "Too many requests to the AI service. Please wait a moment and try again.",
};

function toResponse(err: unknown): Response {
  if (err instanceof ApiHttpError) {
    return fail(err.code, err.message, err.status, err.retryAfterSec ? { "Retry-After": String(err.retryAfterSec) } : undefined);
  }
  if (err instanceof AiError) {
    return fail(err.code, AI_MESSAGES[err.code], err.code === "rate_limited" ? 429 : STATUS[err.code]);
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const path = first?.path.join(".") || "body";
    return fail("validation_error", `Invalid ${path}: ${first?.message ?? "invalid value"}`);
  }
  // Never leak internals: log a short diagnostic server-side only.
  const e = err as { name?: string; message?: string };
  console.error("[api] unhandled error:", e?.name, String(e?.message ?? "").slice(0, 200));
  return fail("internal_error", "Something went wrong. Please try again.");
}

type Handler<C> = (request: Request, context: C) => Promise<Response>;

function normaliseOrigin(value: string): string | null {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

/** Allowed origins: APP_ORIGIN (comma-separated allow-list) when set, else the request's own origin. x-forwarded-host is never trusted. */
function allowedOrigins(request: Request): string[] {
  const configured = (process.env.APP_ORIGIN ?? "")
    .split(",")
    .map((o) => normaliseOrigin(o))
    .filter((o): o is string => Boolean(o));
  if (configured.length > 0) return configured;
  const own = normaliseOrigin(request.url);
  return own ? [own] : [];
}

/**
 * CSRF defence for mutating requests (POST/PATCH/PUT/DELETE): require an Origin header that matches the
 * allow-list, or, when Origin is absent, Sec-Fetch-Site: same-origin. Anything else is rejected.
 */
function isAllowedMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    const o = normaliseOrigin(origin);
    return o !== null && allowedOrigins(request).includes(o);
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}

const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/** Wraps a route handler: Origin check on mutating requests and safe error mapping. */
export function withErrors<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      if (MUTATING.has(request.method.toUpperCase()) && !isAllowedMutation(request)) {
        return fail("forbidden", "Cross-origin requests are not allowed.");
      }
      return await handler(request, context);
    } catch (err) {
      return toResponse(err);
    }
  };
}

export type IdParams<K extends string = "id"> = { params: Promise<Record<K, string>> };
