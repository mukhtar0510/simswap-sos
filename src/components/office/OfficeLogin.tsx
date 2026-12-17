"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Info,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { OFFICE_PROVIDERS, type OfficeProvider, type ProviderId } from "@/lib/office/catalog";
import { getOfficeMe, leaveOfficeDemo, requestOfficeSignInCode, verifyOfficeSignInCode } from "@/lib/office/client";
import { COMPANY_EMAIL_DOMAINS, demoEmailDomain, domainHint } from "@/lib/office/domains";
import { OfficeApiError } from "@/lib/office/errors";
import { OFFICE_DEMO_CODE, demoAgentEmail } from "@/lib/office/session";
import { isDemoMode } from "@/lib/supabase/config";

type Step = 0 | 1 | 2;
const STEPS = ["Network", "Company email", "Code"] as const;
const RESEND_SECONDS = 60;

const ASIDE_POINTS = [
  "Office-scoped case queue with search and filters",
  "Assignment for agents, supervisors and office admins",
  "Customer communication log and internal notes",
  "Provider verification checks and a full audit trail",
];

const HEADINGS: Record<Step, { title: string; sub: string }> = {
  0: {
    title: "Choose your network",
    sub: "Pick the network you work for. Each office sees only its own cases.",
  },
  1: {
    title: "Enter your company email",
    sub: "We send a sign-in code to your work address. Only company email addresses can sign in, which confirms you work for this network.",
  },
  2: {
    title: "Enter the code we emailed you",
    sub: "Open the email from SIM Office Desk on any device and type the 6-digit code here. It expires after 10 minutes.",
  },
};

function message(err: unknown, fallback: string): string {
  return err instanceof OfficeApiError ? err.message : fallback;
}

export function OfficeLogin() {
  const router = useRouter();
  const demo = isDemoMode();
  const [step, setStep] = useState<Step>(0);
  const [providerId, setProviderId] = useState<ProviderId | null>(null);
  const [branchId, setBranchId] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Already signed in? Go straight to the case desk.
  useEffect(() => {
    let active = true;
    // Coming back from the demo desk: drop the demo session so this page signs in for real.
    leaveOfficeDemo();
    getOfficeMe()
      .then((me) => {
        if (active && me) router.replace("/office/dashboard");
      })
      .catch(() => {
        /* not signed in: stay on the login page */
      });
    return () => {
      active = false;
    };
  }, [router]);

  // Move focus to the new step's heading so screen readers announce where the user is.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  const provider: OfficeProvider | null = OFFICE_PROVIDERS.find((p) => p.id === providerId) ?? null;
  const domains = provider ? (demo ? [demoEmailDomain(provider.id)] : COMPANY_EMAIL_DOMAINS[provider.id]) : [];
  const hint = domainHint(domains);

  function choose(p: OfficeProvider) {
    setProviderId(p.id);
    setBranchId(p.branches[0]?.id ?? "");
    setEmail(demo ? demoAgentEmail(p.id) : "");
    setCode("");
    setError(null);
    setNotice(null);
    setStep(1);
  }

  function back() {
    setError(null);
    setNotice(null);
    setStep(step === 2 ? 1 : 0);
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!provider || busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await requestOfficeSignInCode(provider.id, email);
      setCode(demo ? OFFICE_DEMO_CODE : "");
      setResendIn(RESEND_SECONDS);
      if (step === 2) setNotice("A new code is on its way. Use the newest email.");
      setStep(2);
    } catch (err) {
      setError(message(err, "We could not send the code. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!provider || busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await verifyOfficeSignInCode(provider.id, branchId, email, code);
      router.replace("/office/dashboard");
    } catch (err) {
      setError(message(err, "Could not sign you in. Check your connection and try again."));
      setBusy(false);
    }
  }

  const head = HEADINGS[step];

  return (
    <div className="of-login">
      <aside className="of-login-aside" aria-label="About SIM Office Desk">
        <div>
          <Link href="/office/login" className="of-mark">
            <span className="of-mark-icon" aria-hidden>
              OD
            </span>
            <span>
              SIM Office Desk
              <span className="of-mark-sub">Telecom staff portal</span>
            </span>
          </Link>
          <h1 className="of-login-title">Case work for SIM service offices.</h1>
          <p className="of-login-copy">
            A separate workspace for telecom office staff. Track customer cases, assign work, log official
            communication, record verification checks and keep a full audit trail.
          </p>
          <div className="of-login-aside-extra">
            <ul className="of-login-points">
              {ASIDE_POINTS.map((t) => (
                <li key={t}>
                  <CheckCircle2 aria-hidden size={15} strokeWidth={2} />
                  {t}
                </li>
              ))}
            </ul>
            <ul className="of-login-networks" aria-label="Supported networks">
              {OFFICE_PROVIDERS.map((p) => (
                <li key={p.id} className="of-logo-tile">
                  <Image src={p.logo} alt={p.name} width={56} height={28} unoptimized style={{ maxHeight: 24 }} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="of-login-aside-foot">
          Separate from the customer incident workspace. This portal does not send messages to customers, and it never
          asks customers for passwords, PINs, one-time codes, BVN or raw identity documents.
        </p>
      </aside>

      <main className="of-login-main" id="main">
        <div className="of-login-card">
          <div className="of-login-panel">
            <p className="of-kicker">Staff access</p>
            <h2
              ref={headingRef}
              tabIndex={-1}
              style={{ margin: "6px 0 0", fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}
            >
              {head.title}
            </h2>
            <p className="of-muted" style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.55 }}>
              {head.sub}
            </p>

            <ol className="of-steps" aria-label="Sign-in progress">
              {STEPS.map((label, i) => (
                <li
                  key={label}
                  className={i === step ? "of-step-active" : i < step ? "of-step-done" : "of-step-todo"}
                  aria-current={i === step ? "step" : undefined}
                  style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <span className="of-step-num" aria-hidden>
                    {i < step ? "✓" : i + 1}
                  </span>
                  <span>
                    {label}
                    <span className="sr-only">{i < step ? " (done)" : i === step ? " (current step)" : ""}</span>
                  </span>
                  {i < STEPS.length - 1 && (
                    <span aria-hidden style={{ margin: "0 4px", color: "var(--of-border-strong)" }}>
                      /
                    </span>
                  )}
                </li>
              ))}
            </ol>

            {provider && step > 0 && (
              <div className="of-selected-office" style={{ marginTop: 20 }}>
                <span className="of-logo-tile of-logo-sm" style={{ borderBottom: `3px solid ${provider.brandColor}` }}>
                  <Image src={provider.logo} alt="" width={64} height={30} unoptimized style={{ maxHeight: 28 }} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{provider.name}</div>
                  <div className="of-subtle">{step === 2 ? email : `Company email: ${hint}`}</div>
                </div>
                <button
                  type="button"
                  className="of-btn of-btn-ghost of-btn-sm"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setStep(0);
                  }}
                  disabled={busy}
                >
                  <ArrowLeft aria-hidden size={15} strokeWidth={1.75} />
                  Change<span className="sr-only"> network</span>
                </button>
              </div>
            )}

            {step === 0 && (
              <div style={{ marginTop: 20 }}>
                <ul className="of-net-grid" aria-label="Networks" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {OFFICE_PROVIDERS.map((p) => (
                    <li key={p.id}>
                      <button type="button" className="of-net-card" onClick={() => choose(p)} style={{ width: "100%" }}>
                        <span className="of-logo-tile of-logo-md" style={{ borderBottom: `3px solid ${p.brandColor}` }}>
                          <Image src={p.logo} alt="" width={92} height={44} unoptimized style={{ maxHeight: 42 }} />
                        </span>
                        <span style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                          <span className="of-net-card-name">{p.name}</span>
                          <span className="of-net-card-meta">
                            {p.branches.length} offices · {p.branches[0]?.city} and more
                          </span>
                        </span>
                        <ArrowRight aria-hidden size={16} strokeWidth={1.75} style={{ color: "var(--of-subtle)" }} />
                      </button>
                    </li>
                  ))}
                </ul>
                {demo && (
                  <div className="of-alert of-alert-warning" style={{ marginTop: 16 }}>
                    <Info aria-hidden size={16} strokeWidth={1.75} />
                    <span>
                      Demo mode is on because Supabase is not configured. Sign-in uses fictional browser-only data and
                      no email is sent.
                    </span>
                  </div>
                )}
              </div>
            )}

            {step === 1 && provider && (
              <form onSubmit={sendCode} noValidate style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
                {demo && (
                  <div className="of-field">
                    <label className="of-label" htmlFor="office-branch">
                      Office branch (demo)
                    </label>
                    <select
                      id="office-branch"
                      className="of-input"
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                    >
                      {provider.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.city}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="of-field">
                  <label className="of-label" htmlFor="office-email">
                    Company email address <span className="of-req">(required)</span>
                  </label>
                  <p id="office-email-hint" className="of-hint">
                    Must end in {hint}. Personal addresses such as Gmail cannot sign in.
                  </p>
                  <div style={{ position: "relative" }}>
                    <Mail
                      aria-hidden
                      size={16}
                      strokeWidth={1.75}
                      style={{
                        position: "absolute",
                        top: "50%",
                        left: 11,
                        transform: "translateY(-50%)",
                        color: "var(--of-subtle)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      id="office-email"
                      className="of-input"
                      style={{ paddingLeft: 34 }}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder={`name@${domains[0] ?? "company.com"}`}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-describedby={error ? "office-email-hint office-login-error" : "office-email-hint"}
                      aria-invalid={error ? true : undefined}
                      required
                      aria-required="true"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="of-alert">
                  <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
                  <span>
                    Your office admin must add your company email before you can sign in. We never ask for a password.
                  </span>
                </div>

                {error && (
                  <div id="office-login-error" className="of-alert of-alert-danger" role="alert">
                    {error}
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
                  <button type="button" className="of-btn of-btn-secondary" onClick={back} disabled={busy}>
                    <ArrowLeft aria-hidden size={16} strokeWidth={1.75} />
                    Back
                  </button>
                  <button type="submit" className="of-btn of-btn-primary" disabled={busy} aria-busy={busy || undefined}>
                    {busy ? (
                      <Loader2 aria-hidden size={16} strokeWidth={1.75} className="of-spin" />
                    ) : (
                      <Mail aria-hidden size={16} strokeWidth={1.75} />
                    )}
                    {busy ? "Sending code…" : "Email me a sign-in code"}
                  </button>
                </div>
              </form>
            )}

            {step === 2 && provider && (
              <form onSubmit={verify} noValidate style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
                {demo ? (
                  <div className="of-alert of-alert-info">
                    <Info aria-hidden size={16} strokeWidth={1.75} />
                    <span>
                      Demo mode sends no email. The demo code <strong>{OFFICE_DEMO_CODE}</strong> is filled in. Put{" "}
                      <strong>supervisor</strong> or <strong>admin</strong> in the email to preview those roles.
                    </span>
                  </div>
                ) : (
                  <div className="of-alert of-alert-success" role="status">
                    <BadgeCheck aria-hidden size={16} strokeWidth={1.75} />
                    <span>
                      If <strong>{email}</strong> is set up for office access, a code is on its way. Check spam if it has
                      not arrived in a minute.
                    </span>
                  </div>
                )}

                <div className="of-field">
                  <label className="of-label" htmlFor="office-code">
                    6-digit sign-in code <span className="of-req">(required)</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <KeyRound
                      aria-hidden
                      size={16}
                      strokeWidth={1.75}
                      style={{
                        position: "absolute",
                        top: "50%",
                        left: 11,
                        transform: "translateY(-50%)",
                        color: "var(--of-subtle)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      id="office-code"
                      className="of-input of-mono"
                      style={{ paddingLeft: 34, letterSpacing: "0.3em", fontSize: 18 }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      aria-describedby={error ? "office-login-error" : undefined}
                      aria-invalid={error ? true : undefined}
                      required
                      aria-required="true"
                      autoFocus
                    />
                  </div>
                </div>

                {notice && (
                  <div className="of-alert of-alert-info" role="status">
                    {notice}
                  </div>
                )}
                {error && (
                  <div id="office-login-error" className="of-alert of-alert-danger" role="alert">
                    {error}
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
                  <button type="button" className="of-btn of-btn-secondary" onClick={back} disabled={busy}>
                    <ArrowLeft aria-hidden size={16} strokeWidth={1.75} />
                    Use a different email
                  </button>
                  <button
                    type="submit"
                    className="of-btn of-btn-primary"
                    disabled={busy || code.length !== 6}
                    aria-busy={busy || undefined}
                  >
                    {busy ? (
                      <Loader2 aria-hidden size={16} strokeWidth={1.75} className="of-spin" />
                    ) : (
                      <Building2 aria-hidden size={16} strokeWidth={1.75} />
                    )}
                    {busy ? "Checking…" : "Sign in to office desk"}
                  </button>
                </div>

                <p className="of-subtle" style={{ margin: 0, fontSize: 13 }}>
                  No email?{" "}
                  <button
                    type="button"
                    className="of-link-btn"
                    onClick={() => void sendCode()}
                    disabled={busy || resendIn > 0}
                    style={{ minHeight: 44 }}
                  >
                    {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
                  </button>
                </p>
              </form>
            )}
          </div>

          <Link href="/office/demo" className="of-demo-link">
            <span>
              <strong>Try the demo desk</strong>
              <span className="of-subtle">Fictional cases in this browser. No sign-in, nothing is sent.</span>
            </span>
            <ArrowRight aria-hidden size={16} strokeWidth={1.75} />
          </Link>

          <p style={{ margin: "16px 0 0", textAlign: "center", fontSize: 13, color: "var(--of-muted)" }}>
            Not telecom staff?{" "}
            <Link href="/" className="of-link">
              Go to the customer site
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
