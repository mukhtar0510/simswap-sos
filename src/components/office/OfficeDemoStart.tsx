"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Info, Loader2, ShieldCheck, UserCog, UserRound } from "lucide-react";
import { OFFICE_PROVIDERS, type ProviderId } from "@/lib/office/catalog";
import { startOfficeDemo } from "@/lib/office/client";
import { OfficeApiError } from "@/lib/office/errors";

type DemoRole = "agent" | "supervisor";

const ROLES: { id: DemoRole; label: string; name: string; text: string; icon: typeof UserRound }[] = [
  {
    id: "agent",
    label: "Agent",
    name: "Ada Obi",
    text: "Logs walk-in reports, messages the customer and records identity checks on assigned cases.",
    icon: UserRound,
  },
  {
    id: "supervisor",
    label: "Supervisor",
    name: "Tunde Bakare",
    text: "Sees the whole office queue, assigns cases to agents and records the final decision.",
    icon: UserCog,
  },
];

const TOUR = [
  "Open a case from the queue and read the customer's timeline.",
  "Assign it, log a call or SMS, and add an internal note.",
  "Record the identity checks and a decision. Each step lands in the audit trail.",
  "Start a new case for a walk-in report.",
];

/**
 * Start page for the office demo desk: pick a network and a role, then open the case desk
 * on fictional data stored in this browser. Works with or without a live backend.
 */
export function OfficeDemoStart() {
  const router = useRouter();
  const [providerId, setProviderId] = useState<ProviderId>(OFFICE_PROVIDERS[0].id);
  const [role, setRole] = useState<DemoRole>("supervisor");
  // A transition, not a busy flag: Next keeps this page mounted after navigating away, and a
  // flag would still read "Opening…" when the user comes back from the desk.
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function open(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    try {
      startOfficeDemo(providerId, role);
    } catch (err) {
      setError(err instanceof OfficeApiError ? err.message : "Could not open the demo desk. Reload and try again.");
      return;
    }
    startTransition(() => router.push("/office/demo/desk"));
  }

  return (
    <main id="main" className="of-demo">
      <div className="of-demo-wrap">
        <Link href="/office/login" className="of-link of-demo-back">
          <ArrowLeft aria-hidden size={15} strokeWidth={1.75} />
          Staff sign in
        </Link>

        <header className="of-demo-head">
          <p className="of-kicker">SIM Office Desk · Demo</p>
          <h1 className="of-demo-title">Try the case desk with fictional cases</h1>
          <p className="of-muted of-demo-sub">
            See how a network office handles a SIM swap report from intake to decision. Everything runs in this
            browser: no sign-in, no email, and nothing is sent to a customer or a network.
          </p>
        </header>

        <form className="of-demo-grid" onSubmit={open}>
          <div className="of-card">
            <div className="of-card-body" style={{ gap: 20 }}>
              <fieldset className="of-demo-fieldset">
                <legend className="of-section-title">1. Network</legend>
                <div className="of-demo-options of-demo-networks">
                  {OFFICE_PROVIDERS.map((p) => (
                    <label key={p.id} className="of-demo-option">
                      <input
                        type="radio"
                        name="network"
                        value={p.id}
                        checked={providerId === p.id}
                        onChange={() => setProviderId(p.id)}
                        className="of-sr-only"
                      />
                      <span className="of-logo-tile of-logo-sm" style={{ borderBottom: `3px solid ${p.brandColor}` }}>
                        <Image src={p.logo} alt="" width={64} height={30} unoptimized style={{ maxHeight: 26 }} />
                      </span>
                      <span className="of-demo-option-text">
                        <span className="of-demo-option-name">{p.shortName}</span>
                        <span className="of-subtle">{p.branches[0]?.name}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="of-demo-fieldset">
                <legend className="of-section-title">2. Role</legend>
                <div className="of-demo-options">
                  {ROLES.map((r) => (
                    <label key={r.id} className="of-demo-option of-demo-role">
                      <input
                        type="radio"
                        name="role"
                        value={r.id}
                        checked={role === r.id}
                        onChange={() => setRole(r.id)}
                        className="of-sr-only"
                      />
                      <r.icon aria-hidden size={18} strokeWidth={1.75} className="of-demo-role-icon" />
                      <span className="of-demo-option-text">
                        <span className="of-demo-option-name">
                          {r.label} <span className="of-subtle">· {r.name}</span>
                        </span>
                        <span className="of-subtle">{r.text}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {error && (
                <div className="of-alert of-alert-danger" role="alert">
                  <Info aria-hidden size={16} strokeWidth={1.75} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="of-btn of-btn-primary of-btn-block" disabled={busy}>
                {busy ? (
                  <Loader2 aria-hidden size={16} strokeWidth={1.75} className="of-spin" />
                ) : (
                  <ArrowRight aria-hidden size={16} strokeWidth={1.75} />
                )}
                {busy ? "Opening…" : "Open the demo desk"}
              </button>
            </div>
          </div>

          <aside className="of-card of-demo-aside" aria-labelledby="demo-tour">
            <div className="of-card-body">
              <h2 id="demo-tour" className="of-section-title">
                What to try
              </h2>
              <ol className="of-demo-tour">
                {TOUR.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              <p className="of-subtle of-demo-note">
                <ShieldCheck aria-hidden size={15} strokeWidth={1.75} />
                Names, numbers and notes are made up. Reset the demo cases at any time from the verification guide.
                Leaving the demo or closing this tab ends the demo session.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
