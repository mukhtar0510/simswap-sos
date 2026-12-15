"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { FormError, FormNotice } from "@/components/auth/AuthHeading";
import { emailSchema } from "@/components/auth/schemas";
import { useAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { UnavailableInDemo } from "./Unavailable";

const schema = z.object({ email: emailSchema });
type Values = z.infer<typeof schema>;

export function EmailSection() {
  const { session } = useAuth();
  const demo = isDemoMode();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(v: Values) {
    setError(null);
    setSentTo(null);
    if (session?.email && v.email.toLowerCase() === session.email.toLowerCase()) {
      return setError("That is already your email address.");
    }
    try {
      const { error: err } = await createClient().auth.updateUser(
        { email: v.email },
        { emailRedirectTo: `${window.location.origin}/auth/confirm?next=/settings` },
      );
      if (err) return setError("We could not start the change. Check the address and try again.");
    } catch {
      return setError("We could not start the change. Check your connection and try again.");
    }
    setSentTo(v.email);
    reset();
  }

  return (
    <Card as="section" aria-labelledby="sec-email">
      <SectionTitle>
        <span id="sec-email">Email</span>
      </SectionTitle>
      {demo ? (
        <UnavailableInDemo />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-muted">
            Current email: <span className="font-medium text-text break-all">{session?.email ?? "unknown"}</span>
          </p>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3">
            <Field label="New email address" error={errors.email?.message}>
              {(p) => <Input type="email" autoComplete="email" inputMode="email" {...p} {...register("email")} />}
            </Field>
            {error && <FormError>{error}</FormError>}
            {sentTo && (
              <FormNotice>
                We sent a link to {sentTo}. Confirm the change using that link. Your email stays the same until you do.
              </FormNotice>
            )}
            <div>
              <Button type="submit" loading={isSubmitting}>
                Change email
              </Button>
            </div>
          </form>
        </div>
      )}
    </Card>
  );
}
