"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { AuthHeading, FormNotice } from "./AuthHeading";
import { DemoNotice } from "./DemoNotice";
import { emailSchema } from "./schemas";

const schema = z.object({ email: emailSchema });
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const demo = isDemoMode();
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(v: Values) {
    try {
      await createClient().auth.resetPasswordForEmail(v.email, {
        redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
      });
    } catch {
      /* Same message either way: never reveal whether an address has an account. */
    }
    setDone(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Reset your password">Enter your email and we will send you a link to choose a new one.</AuthHeading>

      {demo ? (
        <DemoNotice />
      ) : done ? (
        <FormNotice>
          If an account exists for that address, we have sent a link. It can take a few minutes. Check spam too.
        </FormNotice>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Field label="Email" error={errors.email?.message}>
            {(p) => <Input type="email" autoComplete="email" inputMode="email" {...p} {...register("email")} />}
          </Field>
          <Button type="submit" variant="primary" loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}

      <p className="text-sm text-text-muted">
        <Link href="/login" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
