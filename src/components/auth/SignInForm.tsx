"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { safeNext, useAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { qk } from "@/lib/api/hooks";
import { AuthHeading, FormError } from "./AuthHeading";
import { DemoNotice } from "./DemoNotice";
import { PasswordInput } from "./PasswordInput";
import { emailSchema } from "./schemas";

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});
type Values = z.infer<typeof schema>;

export function SignInForm({ next, error }: { next?: string; error?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useAuth();
  const demo = isDemoMode();
  const target = safeNext(next);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (session) router.replace(target);
  }, [session, router, target]);

  async function onSubmit(v: Values) {
    setFormError(null);
    try {
      const { error: err } = await createClient().auth.signInWithPassword(v);
      if (err) return setFormError("We could not sign you in. Check your email and password.");
    } catch {
      return setFormError("We could not sign you in. Check your connection and try again.");
    }
    await qc.invalidateQueries({ queryKey: qk.session });
    router.replace(target);
  }

  const q = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Sign in">Sign in to see your incident records.</AuthHeading>

      {error === "link_invalid" && (
        <FormError>That link has expired or was already used. Request a new one.</FormError>
      )}

      {demo ? (
        <DemoNotice next={next} />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Field label="Email" error={errors.email?.message}>
            {(p) => <Input type="email" autoComplete="email" inputMode="email" {...p} {...register("email")} />}
          </Field>
          <Field label="Password" error={errors.password?.message}>
            {(p) => <PasswordInput autoComplete="current-password" {...p} {...register("password")} />}
          </Field>
          <div className="-mt-2">
            <Link
              href="/forgot-password"
              className="inline-flex min-h-11 items-center text-sm text-accent-strong underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          {formError && <FormError>{formError}</FormError>}
          <Button type="submit" variant="primary" loading={isSubmitting}>
            Sign in
          </Button>
        </form>
      )}

      <p className="text-sm text-text-muted">
        New here?{" "}
        <Link href={`/signup${q}`} className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
