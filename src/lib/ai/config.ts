import "server-only";

/** Server-only AI configuration. The key and model are never exposed to the client. */
export function getGeminiApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() ?? "";
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() ?? "";
}

/** True when both key and model are set; otherwise the deterministic mock is used. */
export function isAiConfigured(): boolean {
  return Boolean(getGeminiApiKey() && getGeminiModel());
}

export const AI_TIMEOUT_MS = 20_000;
