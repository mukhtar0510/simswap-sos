"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { setFlash, useAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { AuthHeading, FormError } from "./AuthHeading";
import { DemoNotice } from "./DemoNotice";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";
import { newPasswordSchema } from "./schemas";

const schema = z
  .object({ password: newPasswordSchema, confirm: z.string().min(1, "Type the password again.") })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });
type Values = z.infer<typeof schema>;

export function ResetPasswordForm() {
  const router = useRouter();
  const { session, isLoading } = useAuth();
  const demo = isDemoMode();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const pw = useWatch({ control, name: "password" }) ?? "";

  async function onSubmit(v: Values) {
    setFormError(null);
    try {
      const { error } = await createClient().auth.updateUser({ password: v.password });
      if (error) return setFormError("We could not update your password. Request a new link and try again.");
    } catch {
      return setFormError("We could not update your password. Check your connection and try again.");
    }
    setFlash("password_updated");
    router.replace("/dashboard");
  }

  if (demo) {
    return (
      <div className="flex flex-col gap-6">
        <AuthHeading title="Choose a new password" />
        <DemoNotice />
      </div>
    );
  }

  if (isLoading) return <p role="status" className="text-sm text-text-muted">Loading…</p>;

  if (!session) {
    return (
      <div className="flex flex-col gap-4">
        <AuthHeading title="This link cannot be used">
          Reset links work once and expire. Request a new one to choose a new password.
        </AuthHeading>
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Choose a new password">Use one you do not use anywhere else.</AuthHeading>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Field label="New password" error={errors.password?.message}>
          {(p) => <PasswordInput autoComplete="new-password" {...p} {...register("password")} />}
        </Field>
        <PasswordStrength value={pw} />
        <Field label="Confirm new password" error={errors.confirm?.message}>
          {(p) => <PasswordInput autoComplete="new-password" {...p} {...register("confirm")} />}
        </Field>
        {formError && <FormError>{formError}</FormError>}
        <Button type="submit" variant="primary" loading={isSubmitting}>
          Update password
        </Button>
      </form>
    </div>
  );
}
