"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { OFFICE_PROVIDERS, type OfficeProvider, type ProviderId } from "@/lib/office/catalog";
import { getOfficeMe, signInOffice } from "@/lib/office/client";
import { OfficeApiError } from "@/lib/office/errors";
import { OFFICE_DEMO_PASSWORD, demoAgentEmail } from "@/lib/office/session";
import { isDemoMode } from "@/lib/supabase/config";

const STEPS = ["Office", "Staff sign in"] as const;

const ASIDE_POINTS = [
  "Office-scoped case queue with search and filters",
  "Assignment for agents, supervisors and office admins",
  "Customer communication log and internal notes",
  "Provider verification checks and a full audit trail",
];

export function OfficeLogin() {
  const router = useRouter();
  const demo = isDemoMode();
  const [step, setStep] = useState<0 | 1>(0);
  const [providerId, setProviderId] = useState<ProviderId | null>(null);
  const [branchId, setBranchId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in? Go straight to the case desk.
  useEffect(() => {
    let active = true;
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

  const provider: OfficeProvider | null = OFFICE_PROVIDERS.find((p) => p.id === providerId) ?? null;

  function choose(p: OfficeProvider) {
    setProviderId(p.id);
    setBranchId(p.branches[0]?.id ?? "");
    setEmail(demo ? demoAgentEmail(p.id) : "");
    setPassword(demo ? OFFICE_DEMO_PASSWORD : "");
    setShowPassword(false);
    setError(null);
    setStep(1);
  }

  function back() {
    setStep(0);
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!provider || busy) return;
    setError(null);
    setBusy(true);
    try {
      await signInOffice(provider.id, branchId, email, password);
      router.replace("/office/dashboard");
    } catch (err) {
      setError(err instanceof OfficeApiError ? err.message : "Could not sign in. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div className="of-login">
      <aside className="of-login-aside">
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
            <div className="of-login-networks" aria-label="Supported networks">
              {OFFICE_PROVIDERS.map((p) => (
                <span key={p.id} className="of-logo-tile" title={p.name}>
                  <Image
                    src={p.logo}
                    alt={`${p.name} logo`}
                    width={56}
                    height={28}
                    unoptimized
                    style={{ maxHeight: 24 }}
                  />
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className="of-login-aside-foot">
          Separate from the customer incident workspace. This portal does not send email or SMS, and it never asks for
          passwords, PINs, OTPs, BVN or raw identity documents.
        </p>
      </aside>

      <main className="of-login-main" id="main">
        <div className="of-login-card">
          <div className="of-login-panel">
            <p className="of-kicker">Staff access</p>
            <h2 style={{ margin: "6px 0 0", fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}>
              {step === 0 ? "Choose your network office" : "Sign in to your office desk"}
            </h2>
            <p className="of-muted" style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.55 }}>
              {step === 0
                ? "Pick the network office you work for. Each office sees only its own cases."
                : "Use the staff account created for your office. Customer accounts cannot sign in here."}
            </p>

            <ol className="of-steps" aria-label="Sign in steps">
              {STEPS.map((label, i) => (
                <li
                  key={label}
                  className={i === step ? "of-step-active" : i < step ? "of-step-done" : "of-step-todo"}
                  style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <span className="of-step-num">{i + 1}</span>
                  <span>{label}</span>
                  {i < STEPS.length - 1 && (
                    <span aria-hidden style={{ margin: "0 4px", color: "var(--of-border-strong)" }}>
                      /
                    </span>
                  )}
                </li>
              ))}
            </ol>

            {step === 0 ? (
              <div style={{ marginTop: 20 }}>
                <div className="of-net-grid" role="list" aria-label="Network offices">
                  {OFFICE_PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="listitem"
                      className="of-net-card"
                      onClick={() => choose(p)}
                    >
                      <span
                        className="of-logo-tile of-logo-md"
                        style={{ borderBottom: `3px solid ${p.brandColor}` }}
                      >
                        <Image
                          src={p.logo}
                          alt={`${p.name} logo`}
                          width={92}
                          height={44}
                          unoptimized
                          style={{ maxHeight: 42 }}
                        />
                      </span>
                      <span style={{ minWidth: 0, flex: 1 }}>
                        <span className="of-net-card-name">{p.name}</span>
                        <span className="of-net-card-meta">
                          {p.branches.length} offices · {p.branches[0]?.city} and more
                        </span>
                      </span>
                      <ArrowRight aria-hidden size={16} strokeWidth={1.75} style={{ color: "var(--of-subtle)" }} />
                    </button>
                  ))}
                </div>
                {demo && (
                  <div className="of-alert of-alert-warning" style={{ marginTop: 16 }}>
                    <Info aria-hidden size={16} strokeWidth={1.75} />
                    <span>
                      Demo mode is on because Supabase is not configured. Sign-in uses fictional browser-only data.
                      Add Supabase keys to use real staff accounts and office data.
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
                {provider && (
                  <div className="of-selected-office">
                    <span
                      className="of-logo-tile of-logo-sm"
                      style={{ borderBottom: `3px solid ${provider.brandColor}` }}
                    >
                      <Image
                        src={provider.logo}
                        alt={`${provider.name} logo`}
                        width={64}
                        height={30}
                        unoptimized
                        style={{ maxHeight: 28 }}
                      />
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{provider.name}</div>
                      <div className="of-subtle">Office staff access</div>
                    </div>
                    <button type="button" className="of-btn of-btn-ghost of-btn-sm" onClick={back}>
                      <ArrowLeft aria-hidden size={15} strokeWidth={1.75} />
                      Change
                    </button>
                  </div>
                )}

                <div className="of-field">
                  <label className="of-label" htmlFor="office-branch">
                    Office branch
                  </label>
                  <select
                    id="office-branch"
                    className="of-input"
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                  >
                    {provider?.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} — {b.city}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="of-field">
                  <label className="of-label" htmlFor="office-email">
                    Staff email
                  </label>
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
                      autoComplete="username"
                      placeholder="you@yourprovider.office"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="of-field">
                  <label className="of-label" htmlFor="office-password">
                    Password
                  </label>
                  <div className="of-password-wrap">
                    <LockKeyhole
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
                      id="office-password"
                      className="of-input"
                      style={{ paddingLeft: 34 }}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="of-password-toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden size={17} strokeWidth={1.75} />
                      ) : (
                        <Eye aria-hidden size={17} strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                </div>

                {demo ? (
                  <div className="of-alert of-alert-info">
                    <Info aria-hidden size={16} strokeWidth={1.75} />
                    <span>
                      Demo sign-in: any email and password with 6 or more characters works. The fields are prefilled.
                      Use an email containing <strong>supervisor</strong> to preview that role.
                    </span>
                  </div>
                ) : (
                  <div className="of-alert">
                    <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
                    <span>
                      Office staff accounts are created by an office admin. If you do not have one, contact your
                      supervisor.
                    </span>
                  </div>
                )}

                {error && (
                  <div className="of-alert of-alert-danger" role="alert">
                    {error}
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
                  <button type="button" className="of-btn of-btn-secondary" onClick={back} disabled={busy}>
                    <ArrowLeft aria-hidden size={16} strokeWidth={1.75} />
                    Back
                  </button>
                  <button type="submit" className="of-btn of-btn-primary" disabled={busy}>
                    {busy ? (
                      <Loader2 aria-hidden size={16} strokeWidth={1.75} className="of-spin" />
                    ) : (
                      <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
                    )}
                    {busy ? "Signing in…" : "Sign in to office desk"}
                  </button>
                </div>
              </form>
            )}
          </div>

          <p style={{ margin: "16px 0 0", textAlign: "center", fontSize: 12, color: "var(--of-muted)" }}>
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
