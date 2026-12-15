import type { ApiErrorCode } from "@/types/api";

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  /** Seconds to wait before retrying (from the Retry-After header on 429). */
  readonly retryAfter?: number;
  constructor(code: ApiErrorCode, message: string, status: number, retryAfter?: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    if (retryAfter !== undefined) this.retryAfter = retryAfter;
  }
}

export function errorText(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.status === 429 || err.code === "rate_limited") {
      return err.retryAfter
        ? `Too many requests — try again in ${err.retryAfter} seconds.`
        : "Too many requests — try again in a moment.";
    }
    return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Try again.";
}
