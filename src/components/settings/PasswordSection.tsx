"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/input";
import { FormError, FormNotice } from "@/components/auth/AuthHeading";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { newPasswordSchema } from "@/components/auth/schemas";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { UnavailableInDemo } from "./Unavailable";

const schema = z
  .object({ password: newPasswordSchema, confirm: z.string().min(1, "Type the password again.") })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });
type Values = z.infer<typeof schema>;

export function PasswordSection() {
  const demo = isDemoMode();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const pw = useWatch({ control, name: "password" }) ?? "";

  async function onSubmit(v: Values) {
    setError(null);
    setDone(false);
    try {
      const { error: err } = await createClient().auth.updateUser({ password: v.password });
      if (err) return setError("We could not update your password. If you signed in a while ago, sign out, sign in again and retry.");
    } catch {
      return setError("We could not update your password. Check your connection and try again.");
    }
    setDone(true);
    reset();
  }

  return (
    <Card as="section" aria-labelledby="sec-password">
      <SectionTitle>
        <span id="sec-password">Password</span>
      </SectionTitle>
      {demo ? (
        <UnavailableInDemo />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3">
          <Field label="New password" error={errors.password?.message}>
            {(p) => <PasswordInput autoComplete="new-password" {...p} {...register("password")} />}
          </Field>
          <PasswordStrength value={pw} />
          <Field label="Confirm new password" error={errors.confirm?.message}>
            {(p) => <PasswordInput autoComplete="new-password" {...p} {...register("confirm")} />}
          </Field>
          {error && <FormError>{error}</FormError>}
          {done && <FormNotice>Your password was updated.</FormNotice>}
          <div>
            <Button type="submit" loading={isSubmitting}>
              Change password
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
