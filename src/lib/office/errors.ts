import type { ApiErrorCode } from "@/types/api";

/** Error shared by the office API client and the browser demo store. */
export class OfficeApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status = 0,
  ) {
    super(message);
    this.name = "OfficeApiError";
  }
}
