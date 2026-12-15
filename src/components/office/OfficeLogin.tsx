"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, IdCard, ShieldCheck, UserRound } from "lucide-react";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { OFFICE_PROVIDERS, type OfficeProvider, type ProviderId } from "@/lib/office/catalog";
import {
  DEMO_PASSWORD,
  createOfficeSession,
  demoStaffEmail,
  getOfficeSession,
  setOfficeSession,
} from "@/lib/office/session";

const STEPS = ["Office", "Sign in"] as const;

export function OfficeLogin() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [providerId, setProviderId] = useState<ProviderId | null>(null);
  const [branchId, setBranchId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // If this browser already has an office session, go straight to the portal.
  useEffect(() => {
    if (getOfficeSession()) router.replace("/office/dashboard");
  }, [router]);

  const provider: OfficeProvider | null = OFFICE_PROVIDERS.find((p) => p.id === providerId) ?? null;

  function choose(p: OfficeProvider) {
    setProviderId(p.id);
    setBranchId(p.branches[0]?.id ?? "");
    setEmail(demoStaffEmail(p.id));
    setPassword(DEMO_PASSWORD);
    setError(null);
    setStep(1);
  }

  function back() {
    setStep(0);
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!provider) return setStep(0);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid staff email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setBusy(true);
    const session = createOfficeSession(provider, branchId, email);
    if (!session) {
      setBusy(false);
      return setError("Could not open a session for that office. Choose a branch and try again.");
    }
    setOfficeSession(session);
    router.replace("/office/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="glass-strong mx-auto flex w-full max-w-5xl items-center justify-between gap-3 rounded-sheet border-border px-4 py-2 shadow-menu">
          <Brand href="/" />
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonClasses("ghost", "hidden sm:inline-flex")}>
              Customer sign in
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="glass-strong relative animate-rise overflow-hidden rounded-sheet p-6 shadow-float sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-accent/10 blur-3xl"
          />

          <div className="relative">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">SIM office portal</p>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-text sm:text-2xl">
              {step === 0 ? "Sign in for SIM office staff" : "Staff sign in"}
            </h1>
            <p className="mt-2 max-w-prose text-sm leading-6 text-text-muted">
              {step === 0
                ? "Choose your network and office branch. Each office sees only the cases for its own network."
                : "Enter your staff details to open the office case queue."}
            </p>

            <ol className="mt-5 flex items-center gap-2 text-xs" aria-label="Sign in steps">
              {STEPS.map((label, i) => (
                <li key={label} className="flex items-center gap-2">
                  <span
                    className={
                      i === step
                        ? "flex size-6 items-center justify-center rounded-full bg-accent-soft font-mono font-medium text-accent-strong shadow-[0_0_0_1px_var(--accent)]"
                        : i < step
                          ? "flex size-6 items-center justify-center rounded-full bg-accent-soft font-mono font-medium text-accent-strong"
                          : "flex size-6 items-center justify-center rounded-full bg-surface-2 font-mono text-text-subtle"
                    }
                  >
                    {i + 1}
                  </span>
                  <span className={i === step ? "font-medium text-text" : "text-text-muted"}>{label}</span>
                  {i < STEPS.length - 1 && <span aria-hidden className="mx-1 h-px w-6 bg-border-strong" />}
                </li>
              ))}
            </ol>

            {step === 0 ? (
              <div className="mt-6">
                <p className="mb-3 flex items-center gap-2 text-sm font-medium text-text">
                  <Building2 aria-hidden className="size-4 text-accent-strong" strokeWidth={1.75} />
                  Choose your network office
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {OFFICE_PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => choose(p)}
                      className="surface-card lift group flex items-center gap-4 rounded-card p-4 text-left hover:border-accent-border"
                    >
                      <span
                        className="flex h-16 w-24 shrink-0 items-center justify-center rounded-card bg-white p-2 shadow-[0_1px_2px_rgb(14_22_38/0.1)]"
                        style={{ borderBottom: `3px solid ${p.brandColor}` }}
                      >
                        <Image
                          src={p.logo}
                          alt={`${p.name} logo`}
                          width={120}
                          height={48}
                          unoptimized
                          className="max-h-11 w-auto max-w-full object-contain"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-text">{p.name}</span>
                        <span className="mt-0.5 block text-xs text-text-muted">
                          {p.branches.length} offices · {p.branches[0]?.city} and more
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="size-4 shrink-0 text-text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent-strong"
                        strokeWidth={1.75}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4">
                {provider && (
                  <div className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-bg/70 p-3">
                    <span className="flex h-12 w-20 shrink-0 items-center justify-center rounded-control bg-white p-1.5 shadow-[0_1px_2px_rgb(14_22_38/0.1)]">
                      <Image
                        src={provider.logo}
                        alt={`${provider.name} logo`}
                        width={96}
                        height={40}
                        unoptimized
                        className="max-h-8 w-auto max-w-full object-contain"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text">{provider.name}</p>
                      <p className="text-xs text-text-muted">Office staff access</p>
                    </div>
                    <button
                      type="button"
                      onClick={back}
                      className="inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm text-accent-strong hover:bg-surface-2"
                    >
                      <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
                      Change
                    </button>
                  </div>
                )}

                <Field label="Office branch">
                  {(p) => (
                    <Select value={branchId} onChange={(e) => setBranchId(e.target.value)} {...p}>
                      {provider?.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.city}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>

                <Field label="Staff email" hint="Use your work email. Demo: add 'supervisor' to preview that role.">
                  {(p) => (
                    <div className="relative">
                      <UserRound
                        aria-hidden
                        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-subtle"
                        strokeWidth={1.75}
                      />
                      <Input
                        type="email"
                        autoComplete="username"
                        inputMode="email"
                        className="pl-9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        {...p}
                      />
                    </div>
                  )}
                </Field>

                <Field label="Password" hint="Demo password is prefilled. Use at least 6 characters.">
                  {(p) => (
                    <PasswordInput
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      {...p}
                    />
                  )}
                </Field>

                {error && (
                  <p role="alert" className="rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-sm text-danger">
                    {error}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Button onClick={back}>
                    <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
                    Back
                  </Button>
                  <Button type="submit" variant="primary" loading={busy}>
                    <ShieldCheck aria-hidden className="size-4" strokeWidth={1.75} />
                    Sign in to office portal
                  </Button>
                </div>
              </form>
            )}

            <p className="mt-6 flex items-start gap-2 rounded-control border border-warning-border bg-warning-soft p-3 text-xs leading-5 text-warning">
              <IdCard aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              Prototype sign-in: this portal uses fictional demo cases and stores the session in this browser. It is
              not connected to real staff accounts or real customer records.
            </p>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-text-muted">
          Not office staff?{" "}
          <Link href="/login" className="text-accent-strong underline-offset-2 hover:underline">
            Sign in to your incident workspace
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
