"use client";

import { GoogleIcon } from "@/components/auth/GoogleButton";
import { Card, SectionTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";

/** Accounts sign in with Google only, so email and password are managed in the Google account. */
export function SignInSection() {
  const { session } = useAuth();
  return (
    <Card as="section" aria-labelledby="sec-signin">
      <SectionTitle>
        <span id="sec-signin">Sign-in method</span>
      </SectionTitle>
      {session?.demo ? (
        <p className="text-sm leading-6 text-text-muted">Demo mode has no sign-in. Real accounts sign in with Google.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2.5 text-sm text-text">
            <GoogleIcon className="size-5 shrink-0" />
            <span>
              Google account <span className="font-medium break-all">{session?.email ?? ""}</span>
            </span>
          </p>
          <p className="text-sm leading-6 text-text-muted">
            Your email address and password are managed by Google. To change them, or to turn on 2-step verification,
            go to{" "}
            <a
              href="https://myaccount.google.com/security"
              target="_blank"
              rel="noreferrer noopener"
              className="text-accent-strong underline underline-offset-2"
            >
              your Google Account security settings
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            .
          </p>
        </div>
      )}
    </Card>
  );
}
