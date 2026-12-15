import { z } from "zod";

export const PASSWORD_MIN = 10;

export const emailSchema = z.string().trim().min(1, "Enter your email address.").email("Enter a valid email address.");

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(128, "Use 128 characters or fewer.");

/** Counts character groups: lower, upper, digit, other. */
export function passwordMix(pw: string): number {
  return [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
}

export type Strength = { level: 0 | 1 | 2 | 3; label: string };

export function passwordStrength(pw: string): Strength {
  if (!pw) return { level: 0, label: "Not entered yet" };
  if (pw.length < PASSWORD_MIN) return { level: 1, label: "Too short" };
  const mix = passwordMix(pw);
  if (mix >= 3 && pw.length >= 12) return { level: 3, label: "Strong" };
  if (mix >= 2) return { level: 2, label: "Good" };
  return { level: 1, label: "Weak: add numbers, capitals or symbols" };
}
