"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { safeNext, useAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { qk } from "@/lib/api/hooks";
import { AuthHeading, FormError, FormNotice } from "./AuthHeading";
import { DemoNotice } from "./DemoNotice";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";
import { emailSchema, newPasswordSchema } from "./schemas";

const schema = z
  .object({
    display_name: z.string().trim().max(60, "Use 60 characters or fewer.").optional(),
    email: emailSchema,
    password: newPasswordSchema,
    confirm: z.string().min(1, "Type the password again."),
    agree: z.boolean().refine((v) => v, "You need to agree to continue."),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });
type Values = z.infer<typeof schema>;

const RESEND_SECONDS = 60;

function CheckEmail({ email, redirectTo }: { email: string; redirectTo: string }) {
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);

  async function resend() {
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) setMsg({ kind: "err", text: "We could not send the email. Wait a moment and try again." });
      else setMsg({ kind: "ok", text: "Sent again. It can take a few minutes to arrive." });
    } catch {
      setMsg({ kind: "err", text: "We could not send the email. Check your connection and try again." });
    } finally {
      setBusy(false);
      setLeft(RESEND_SECONDS);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex size-11 items-center justify-center rounded-card bg-accent-soft text-accent-strong">
        <MailCheck aria-hidden className="size-5" strokeWidth={1.75} />
      </div>
      <AuthHeading title="Check your email">
        If we can create an account for <span className="font-medium text-text break-all">{email}</span>, we have sent a
        link to confirm it. Open the link on this device to finish.
      </AuthHeading>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-text-muted">
        <li>Look in spam or junk if it does not arrive within a few minutes.</li>
        <li>Wrong address? Go back and start again.</li>
      </ul>
      {msg && (msg.kind === "ok" ? <FormNotice>{msg.text}</FormNotice> : <FormError>{msg.text}</FormError>)}
      <Button onClick={resend} loading={busy} disabled={left > 0}>
        {left > 0 ? `Resend email in ${left}s` : "Resend email"}
      </Button>
      <p className="text-sm text-text-muted">
        Already confirmed?{" "}
        <Link href="/login" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useAuth();
  const demo = isDemoMode();
  const target = safeNext(next);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ email: string; redirectTo: string } | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { agree: false } });
  const pw = useWatch({ control, name: "password" }) ?? "";

  useEffect(() => {
    if (session && !sent) router.replace(target);
  }, [session, sent, router, target]);

  async function onSubmit(v: Values) {
    setFormError(null);
    const redirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent(target)}`;
    try {
      const { data, error } = await createClient().auth.signUp({
        email: v.email,
        password: v.password,
        options: { data: { display_name: v.display_name?.trim() || null }, emailRedirectTo: redirectTo },
      });
      if (error) return setFormError("We could not create the account. Check the details and try again.");
      if (data.session) {
        // Email confirmation is off in this project: the user is already signed in.
        await qc.invalidateQueries({ queryKey: qk.session });
        router.replace(target);
        return;
      }
      // Same screen whether or not the address already has an account.
      setSent({ email: v.email, redirectTo });
    } catch {
      setFormError("We could not create the account. Check your connection and try again.");
    }
  }

  if (sent) return <CheckEmail email={sent.email} redirectTo={sent.redirectTo} />;

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Create an account">An account keeps your incident records private to you.</AuthHeading>

      {demo ? (
        <DemoNotice next={next} />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Field label="What should we call you?" optional error={errors.display_name?.message}>
            {(p) => <Input autoComplete="nickname" maxLength={60} {...p} {...register("display_name")} />}
          </Field>
          <Field label="Email" error={errors.email?.message}>
            {(p) => <Input type="email" autoComplete="email" inputMode="email" {...p} {...register("email")} />}
          </Field>
          <Field
            label="Password"
            hint="Use one you do not use anywhere else. Never use a bank or phone PIN."
            error={errors.password?.message}
          >
            {(p) => <PasswordInput autoComplete="new-password" {...p} {...register("password")} />}
          </Field>
          <PasswordStrength value={pw} />
          <Field label="Confirm password" error={errors.confirm?.message}>
            {(p) => <PasswordInput autoComplete="new-password" {...p} {...register("confirm")} />}
          </Field>

          <div className="flex flex-col gap-1.5">
            <label className="flex min-h-11 items-start gap-3 text-sm text-text">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-accent"
                aria-invalid={errors.agree ? true : undefined}
                aria-describedby={errors.agree ? "agree-err" : undefined}
                {...register("agree")}
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" target="_blank" className="text-accent-strong underline underline-offset-2">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" target="_blank" className="text-accent-strong underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errors.agree && (
              <p id="agree-err" role="alert" className="text-sm text-danger">
                {errors.agree.message}
              </p>
            )}
          </div>

          {formError && <FormError>{formError}</FormError>}
          <Button type="submit" variant="primary" loading={isSubmitting}>
            Create account
          </Button>
        </form>
      )}

      <p className="text-sm text-text-muted">
        Already have an account?{" "}
        <Link
          href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
