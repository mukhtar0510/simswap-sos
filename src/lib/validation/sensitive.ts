/**
 * Sensitive-data guard. Heuristic (regex + Luhn), so it will have false positives and negatives.
 * - "high" findings (password/PIN/OTP/card/BVN near the word BVN) block free-text writes and are always redacted before AI.
 * - "low" findings (an unlabelled 11-digit number not starting with 0 that might be a BVN) are redacted for AI only.
 *   Numbers starting with 0 are treated as Nigerian phone numbers and left alone.
 * Pure module with no imports so it is easy to unit test.
 */
export type SensitiveKind = "password" | "pin" | "otp" | "card" | "bvn" | "bvn_possible";

export interface SensitiveFinding {
  kind: SensitiveKind;
  severity: "high" | "low";
  start: number;
  end: number;
}

export interface SensitiveResult {
  found: boolean;
  /** True when at least one high-severity finding exists. */
  blocking: boolean;
  kinds: SensitiveKind[];
  findings: SensitiveFinding[];
}

export function luhnValid(digits: string): boolean {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return digits.length > 0 && sum % 10 === 0;
}

const KEYWORD_PATTERNS: Array<{ kind: SensitiveKind; re: RegExp }> = [
  {
    kind: "otp",
    re: /\b(?:otp|one[- ]?time(?:[- ]?(?:pass)?code|[- ]?password|[- ]?pin)?|verification code|authenticat(?:ion|or) code|security code|confirmation code|token)\b[^\n\d]{0,25}\d{4,8}\b/gi,
  },
  { kind: "pin", re: /\b(?:pin|passcode)\b[^\n\d]{0,15}\d{4,6}\b/gi },
  { kind: "password", re: /\b(?:password|passwd|pwd|passphrase)\b\s*(?:is|was|:|=)\s*\S+/gi },
  { kind: "bvn", re: /\bbvn\b[^\n\d]{0,25}\d{11}\b/gi },
  { kind: "bvn", re: /\b\d{11}\b(?=[^\n]{0,10}\bbvn\b)/gi },
];

export function detectSensitive(text: string): SensitiveResult {
  const findings: SensitiveFinding[] = [];
  if (!text) return { found: false, blocking: false, kinds: [], findings };

  for (const { kind, re } of KEYWORD_PATTERNS) {
    for (const m of text.matchAll(re)) {
      findings.push({ kind, severity: "high", start: m.index!, end: m.index! + m[0].length });
    }
  }
  // Card numbers: 13-19 digits, optionally separated by single spaces or dashes, Luhn-valid.
  for (const m of text.matchAll(/(?<![\d])\d(?:[ -]?\d){12,18}(?![\d])/g)) {
    const digits = m[0].replace(/[ -]/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) {
      findings.push({ kind: "card", severity: "high", start: m.index!, end: m.index! + m[0].length });
    }
  }
  // Unlabelled 11-digit numbers not starting with 0 (phone numbers start with 0).
  for (const m of text.matchAll(/(?<![\d])[1-9]\d{10}(?![\d])/g)) {
    const overlaps = findings.some((f) => m.index! < f.end && m.index! + 11 > f.start);
    if (!overlaps) findings.push({ kind: "bvn_possible", severity: "low", start: m.index!, end: m.index! + 11 });
  }

  const kinds = [...new Set(findings.map((f) => f.kind))];
  return { found: findings.length > 0, blocking: findings.some((f) => f.severity === "high"), kinds, findings };
}

/** Replaces all findings with [REDACTED]. Use before sending any text to an AI provider. */
export function redactSensitive(text: string): { text: string; result: SensitiveResult } {
  const result = detectSensitive(text);
  if (!result.found) return { text, result };
  const sorted = [...result.findings].sort((a, b) => a.start - b.start);
  let out = "";
  let cursor = 0;
  for (const f of sorted) {
    if (f.end <= cursor) continue;
    out += text.slice(cursor, Math.max(f.start, cursor)) + "[REDACTED]";
    cursor = f.end;
  }
  return { text: out + text.slice(cursor), result };
}

export const SENSITIVE_BLOCK_MESSAGE =
  "This text looks like it contains a password, PIN, one-time code, BVN or card number. Remove it and try again. SIMSwap SOS never needs these.";
