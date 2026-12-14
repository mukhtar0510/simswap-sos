export type AiErrorCode = "ai_unavailable" | "ai_timeout" | "ai_invalid_output" | "rate_limited";

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "AiError";
  }
}
