"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { safeNext, useAuth } from "@/lib/auth";
import { isDemoMode } from "@/lib/supabase/config";
import { AuthHeading, FormError } from "./AuthHeading";
import { DemoNotice } from "./DemoNotice";
import { GoogleSignInButton } from "./GoogleButton";

const ERRORS: Record<string, string> = {
  signin_failed: "Google sign-in did not finish. Try again.",
  // Older email links still land here with this code.
  link_invalid: "That link has expired or was already used. Sign in with Google instead.",
};

/**
 * Sign in and sign up are the same Google flow: a new Google account gets a SIMSwap SOS
 * account on first sign-in. `mode` only changes the wording.
 */
export function SignInForm({ next, error, mode = "signin" }: { next?: string; error?: string; mode?: "signin" | "signup" }) {
  const router = useRouter();
  const { session } = useAuth();
  const demo = isDemoMode();
  const target = safeNext(next);

  useEffect(() => {
    if (session) router.replace(target);
  }, [session, router, target]);

  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  const signup = mode === "signup";
  const message = error ? (ERRORS[error] ?? ERRORS.signin_failed) : null;

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title={signup ? "Create an account" : "Sign in"}>
        {signup
          ? "Use your Google account. Your incident records stay private to you."
          : "Sign in with your Google account to see your incident records."}
      </AuthHeading>

      {message && <FormError>{message}</FormError>}

      {demo ? (
        <DemoNotice next={next} />
      ) : (
        <div className="flex flex-col gap-4">
          <GoogleSignInButton next={target} label={signup ? "Sign up with Google" : "Continue with Google"} />
          <p className="text-xs leading-5 text-text-muted">
            By continuing you agree to the{" "}
            <Link href="/terms" className="text-accent-strong underline underline-offset-2">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-accent-strong underline underline-offset-2">
              Privacy Policy
            </Link>
            . We only receive your name and email address from Google, never your Google password.
          </p>
          <p className="flex items-start gap-2 rounded-control border border-border bg-surface px-3 py-2.5 text-xs leading-5 text-text-muted">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-strong" strokeWidth={1.75} />
            SIMSwap SOS never asks for your phone PIN, one-time codes, BVN or bank details.
          </p>
        </div>
      )}

      <p className="text-sm text-text-muted">
        {signup ? "Already have an account? " : "New here? "}
        <Link
          href={`${signup ? "/login" : "/signup"}${q}`}
          className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline"
        >
          {signup ? "Sign in" : "Create an account"}
        </Link>
      </p>

      <p className="-mt-4 text-sm text-text-muted">
        Work at a SIM service office?{" "}
        <Link href="/office/login" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          Staff sign in
        </Link>
      </p>
    </div>
  );
}
