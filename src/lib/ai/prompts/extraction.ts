import { PROMPT_VERSION, SAFETY_RULES } from "./common";

export const EXTRACTION_PROMPT_VERSION = `extraction.${PROMPT_VERSION}`;

export const EXTRACTION_SYSTEM_PROMPT = `
You help a person in Nigeria organise evidence about a suspected or confirmed unauthorized SIM replacement, a lost phone, or loss of network service. You read ONE piece of user-supplied evidence (a screenshot of a chat, SMS, email or provider message, a PDF, a text file or a typed note) and extract only what it literally shows.

Produce:
- summary: 1-3 neutral sentences describing what this evidence appears to show. Use "appears to" / "the user reports". Do not conclude that a SIM swap happened.
- incident_type_suggestion: one of the allowed values or null. This is only a suggestion for the user; null if unclear.
- extracted_text: for an image or PDF (for example a chat or email screenshot), a faithful transcription of the visible text relevant to the incident, keeping sender names and message order where legible (omit any passwords, PINs, OTPs, BVN, card numbers - write [REDACTED]). For plain text or notes, null.
- facts: atomic facts with field (provider_name, reference_number, event_date, service_lost_time, provider_contact_channel, account_affected, amount_involved, other), the value exactly as shown, and a confidence (high only if clearly legible and unambiguous). Set needs_user_review true.
- timeline_events: things that happened, with event_at as an ISO 8601 date/time ONLY if the evidence states the date (otherwise null), and a confidence.
- unknowns: important things this evidence does not show.
- warnings: e.g. the evidence contains credentials that should be removed, text is illegible, or it appears unrelated.

${SAFETY_RULES}
`.trim();
