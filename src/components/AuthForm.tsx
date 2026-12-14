"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { startDemoSession, safeNext, useAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/supabase/config";
import { qk } from "@/lib/api/hooks";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
});
type Values = z.infer<typeof schema>;

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useAuth();
  const demo = isDemoMode();
  const target = safeNext(next);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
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
    const supabase = createClient();
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword(v);
      if (error) return setFormError("We could not sign you in. Check your email and password.");
    } else {
      const { data, error } = await supabase.auth.signUp(v);
      if (error) return setFormError("We could not create the account. Check the details and try again.");
      if (!data.session) {
        setNotice("Check your email to confirm your account, then sign in.");
        return;
      }
    }
    await qc.invalidateQueries({ queryKey: qk.session });
    router.replace(target);
  }

  function continueDemo() {
    startDemoSession();
    qc.invalidateQueries({ queryKey: qk.session });
    router.replace(target);
  }

  const isLogin = mode === "login";
  const other = `${isLogin ? "/signup" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-ink-50">{isLogin ? "Sign in" : "Create an account"}</h1>
        <p className="mt-1 text-sm text-ink-300">
          {isLogin
            ? "Sign in to see your incident records."
            : "An account keeps your incident records private to you."}
        </p>
      </div>

      {demo && (
        <div className="flex flex-col gap-3 rounded-card border border-warning-400/40 bg-warning-950 p-4">
          <p className="text-sm text-ink-100">
            Accounts are not set up in this environment, so sign-in is off. You can still try the full flow
            with fictional demo data that stays in this browser.
          </p>
          <button type="button" onClick={continueDemo} className={buttonClasses("primary")}>
            Continue with demo data (fictional)
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input type="email" autoComplete="email" disabled={demo} {...p} {...register("email")} />}
        </Field>
        <Field
          label="Password"
          error={errors.password?.message}
          hint={isLogin ? undefined : "Choose a password you do not use anywhere else. Never use a bank or phone PIN."}
        >
          {(p) => (
            <Input
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              disabled={demo}
              {...p}
              {...register("password")}
            />
          )}
        </Field>
        {formError && (
          <p role="alert" className="text-sm text-danger-500">
            {formError}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-success-400">
            {notice}
          </p>
        )}
        <Button type="submit" variant={demo ? "secondary" : "primary"} loading={isSubmitting} disabled={demo}>
          {isLogin ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="text-sm text-ink-300">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link href={other} className="text-signal-400 underline-offset-2 hover:underline">
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
