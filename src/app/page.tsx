import Link from "next/link";
import { Check, X } from "lucide-react";
import { Brand } from "@/components/Brand";
import { FlashNotice } from "@/components/FlashNotice";
import { SiteFooter } from "@/components/SiteFooter";
import { buttonClasses } from "@/components/ui/button";
import { ProvenanceTag } from "@/components/ProvenanceTag";

const does = [
  "Record what happened, in your own words, with a date and a provider.",
  "Keep evidence in one place: screenshots, messages, PDFs and notes.",
  "Review details an AI model pulled out of that evidence. Accept, correct or reject each one.",
  "List the services that depend on your number, so you know what to check first.",
  "Follow a prioritized checklist. Each step shows its official source, or says it has none.",
  "Prepare editable complaint drafts. You send them yourself.",
];

const doesNot = [
  "Detect a SIM swap. It only knows what you tell it.",
  "Reverse a SIM swap or get your number back.",
  "Freeze accounts or change anything on your behalf.",
  "Contact your provider, bank or regulator for you.",
  "Promise any outcome or response time.",
];

const never = ["Passwords", "PINs", "One-time codes (OTPs)", "BVN", "Full card numbers", "Bank login details"];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Brand />
        <Link href="/login" className={buttonClasses("ghost")}>
          Sign in
        </Link>
      </header>

      <FlashNotice />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 sm:px-6">
        <section className="grid gap-8 py-10 md:grid-cols-[1.4fr_1fr] md:py-16">
          <div className="flex flex-col items-start gap-5">
            <p className="font-mono text-sm text-text-muted">For people in Nigeria</p>
            <h1 className="max-w-xl text-xl font-semibold leading-tight text-text sm:text-2xl">
              If your SIM may have been replaced without your say-so, keep your response organized.
            </h1>
            <p className="max-w-prose text-base text-text">
              SIMSwap SOS is a workspace for the hours and days after. You write down what happened, attach evidence,
              work through a short checklist, and prepare complaints that you submit yourself through the official
              channel.
            </p>
            <div className="flex flex-col items-start gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/signup" className={buttonClasses("primary", "px-5")}>
                  Create a free account
                </Link>
                <Link href="/login" className={buttonClasses("secondary", "px-5")}>
                  Sign in
                </Link>
              </div>
              <p className="text-sm text-text-muted">
                Your records are private to your account. Starting a record takes a few minutes, and you can add more later.
              </p>
            </div>
          </div>

          <aside
            aria-label="Case file preview"
            className="self-start rounded-card border border-border bg-bg p-4 font-mono text-sm shadow-card"
          >
            <p className="text-text-subtle">CASE FILE (example layout)</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-text-subtle">Case</dt>
              <dd className="text-text">SOS-0000</dd>
              <dt className="text-text-subtle">Status</dt>
              <dd className="text-text">Record created</dd>
              <dt className="text-text-subtle">Confirmation</dt>
              <dd className="text-text">Not confirmed by provider</dd>
            </dl>
            <p className="mt-4 border-t border-border pt-3 font-sans text-sm text-text-muted">
              This report is based on the information you provide. It does not independently confirm a SIM
              replacement.
            </p>
          </aside>
        </section>

        <section aria-labelledby="does" className="grid gap-6 border-t border-border py-10 md:grid-cols-2">
          <div>
            <h2 id="does" className="mb-4 text-lg font-semibold text-text">
              What it does
            </h2>
            <ol className="flex flex-col gap-3">
              {does.map((t, i) => (
                <li key={t} className="flex gap-3 text-sm text-text">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-control border border-border-strong font-mono text-xs text-text-muted">
                    {i + 1}
                  </span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-card border border-border bg-surface p-5">
            <h2 className="mb-4 text-lg font-semibold text-text">What it does not do</h2>
            <ul className="flex flex-col gap-3">
              {doesNot.map((t) => (
                <li key={t} className="flex gap-3 text-sm text-text">
                  <X aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" strokeWidth={1.75} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="never" className="grid gap-6 border-t border-border py-10 md:grid-cols-2">
          <div>
            <h2 id="never" className="mb-3 text-lg font-semibold text-text">
              Never enter or upload
            </h2>
            <ul className="grid grid-cols-2 gap-2">
              {never.map((t) => (
                <li key={t} className="flex items-center gap-2 text-sm text-text">
                  <X aria-hidden className="size-4 shrink-0 text-danger" strokeWidth={1.75} />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-text-muted">
              Do not upload passwords, PINs, OTPs, full card details or bank login information.
            </p>
          </div>
          <div>
            <h2 className="mb-3 text-lg font-semibold text-text">Every detail says where it came from</h2>
            <ul className="flex flex-col gap-2">
              {(
                [
                  ["reported", "You typed it."],
                  ["extracted", "Read from your evidence. Check it before relying on it."],
                  ["official_source", "Taken from a cited official page."],
                  ["ai_suggestion", "Suggested by an AI model. Verify it."],
                ] as const
              ).map(([p, t]) => (
                <li key={p} className="flex flex-wrap items-center gap-2 text-sm text-text">
                  <ProvenanceTag provenance={p} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex gap-2 text-sm text-text-muted">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-text-subtle" strokeWidth={1.75} />
              AI-assisted information may be incomplete. Review extracted details and check the cited official
              source.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
