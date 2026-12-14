# AI behaviour

Route handlers import only from `@/lib/ai` (`extractEvidence`, `summarizeIncident`, `generateRecoveryPlan`, `draftComplaint`). Provider = Gemini (`@google/genai`) when `GEMINI_API_KEY` and `GEMINI_MODEL` are both set, otherwise the deterministic mock (`mock-deterministic-v1`). Config is server-only (`src/lib/ai/config.ts`).

## Pipeline guarantees
- Inputs are redacted (`redactSensitive`: passwords, PINs, OTPs, BVN, Luhn-valid card numbers) before leaving the server. Images and PDFs cannot be redacted: they are sent as `inlineData`, so the UI must warn users not to upload screenshots showing credentials.
- Untrusted text is wrapped in `<untrusted_data>` blocks; system prompts (`src/lib/ai/prompts/*`) say to ignore instructions inside them. Prompt version strings: `*.prompts.v1`.
- Output is requested as JSON (`responseMimeType: application/json` + `responseJsonSchema` generated from the Zod schema) and then validated with Zod (`src/lib/ai/schemas.ts`, versions `extraction.v1`, `summary.v1`, `recovery_plan.v1`, `complaint.v1`). One retry on malformed output, ~30 s timeout per attempt. Errors are normalised to `AiError` (`ai_unavailable | ai_timeout | ai_invalid_output | rate_limited`).
- Model output is also redacted again before storage.

## What AI can and cannot change
- Extraction: creates facts with `review_state: pending` and timeline events with provenance `extracted` plus confidence. Re-analysis replaces pending facts and old extracted events; reviewed facts are kept.
- AI never sets `incident_type`, `confirmation_state` or `status`. A suggested type appears only as a warning in the summary.
- Recovery plan: server templates (`src/lib/incidents/recovery-templates.ts`, no deadlines/numbers) are the baseline. The model may reorder, re-explain, and add up to 4 source-backed extras. `mergeRecoveryPlan` takes titles and priorities of templates from the server, accepts only citations from retrieved sources, requires a source for extras, and discards explanations that state timeframes, URLs or phone numbers not present in the cited passage. If the AI call fails, the plan falls back to templates.
- Retrieval: Postgres full text (`websearch_to_tsquery`) over `knowledge_chunks`, sources `current` or `needs_review`. No match -> no sources -> actions are general guidance (`source: null`); UI labels `needs_review`.
- Complaint drafts use placeholders and list `missing_fields`; the user edits and sends them manually.

## Fallbacks
- No key: mock provider (pattern-matching extraction, templated summary/draft). It does not read images or PDFs.
- Analyze failure: status `failed_analysis`, error returned, retry allowed.
- Not verified live: the Gemini request shape was written against the installed SDK types; `responseJsonSchema` acceptance of Zod's JSON Schema (nullable `anyOf`) should be tested against the chosen model.
