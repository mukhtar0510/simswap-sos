import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Sparkles, X } from "lucide-react";
import { Brand } from "@/components/Brand";
import { FlashNotice } from "@/components/FlashNotice";
import { HeroVisual } from "@/components/HeroVisual";
import { SiteFooter } from "@/components/SiteFooter";
import { buttonClasses } from "@/components/ui/button";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { ThemeToggle } from "@/components/ThemeToggle";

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
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="glass-strong mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-sheet border-border px-4 py-2 shadow-menu">
          <Brand />
          <nav aria-label="Page sections" className="hidden items-center gap-1 md:flex">
            <Link
              href="#what-it-does"
              className="rounded-control px-3 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              What it does
            </Link>
            <Link
              href="#safety"
              className="rounded-control px-3 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              Safety and limits
            </Link>
            <Link
              href="#provenance"
              className="rounded-control px-3 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              Where details come from
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className={buttonClasses("secondary", "px-4")}>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <FlashNotice />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div className="flex animate-rise flex-col items-start gap-5">
            <p className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-xs text-text-muted">
              <span className="pulse-dot inline-block size-1.5 rounded-full bg-accent" aria-hidden />
              For people in Nigeria
            </p>
            <h1 className="max-w-2xl text-balance text-2xl font-semibold leading-[1.1] tracking-tight text-text sm:text-[2.75rem]">
              If your SIM may have been replaced without your say-so,{" "}
              <span className="text-accent-strong">keep your response organized.</span>
            </h1>
            <p className="max-w-prose text-base leading-7 text-text-muted">
              SIMSwap SOS is a workspace for the hours and days after. You write down what happened, attach evidence,
              work through a short checklist, and prepare complaints that you submit yourself through the official
              channel.
            </p>
            <div className="flex flex-col items-start gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/signup" className={buttonClasses("primary", "px-5 shadow-glow")}>
                  Create a free account
                  <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
                </Link>
                <Link href="/login" className={buttonClasses("secondary", "px-5")}>
                  Sign in
                </Link>
              </div>
              <p className="flex items-start gap-2 text-sm text-text-muted">
                <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} />
                Your records are private to your account. Starting a record takes a few minutes, and you can add more later.
              </p>
            </div>
          </div>

          <div className="animate-rise [animation-delay:120ms]">
            <HeroVisual />
          </div>
        </section>

        <section id="what-it-does" aria-labelledby="does" className="scroll-mt-28 py-12">
          <div className="mb-7 flex flex-col gap-2">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">One guided workspace</p>
            <h2 id="does" className="text-xl font-semibold tracking-tight text-text">
              What it does
            </h2>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {does.map((t, i) => (
              <li
                key={t}
                className="surface-card lift group flex gap-3 rounded-card p-4"
                style={{ animationDelay: `${i * 45}ms` }}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-control border border-accent-border bg-accent-soft font-mono text-xs font-medium text-accent-strong transition-transform duration-200 group-hover:scale-105">
                  {i + 1}
                </span>
                <span className="text-sm leading-6 text-text">{t}</span>
              </li>
            ))}
          </ol>
        </section>

        <section id="safety" aria-labelledby="limits" className="grid scroll-mt-28 gap-4 py-12 md:grid-cols-[1.05fr_1fr]">
          <div className="glass-ink relative overflow-hidden rounded-sheet p-6 sm:p-7">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/25 blur-3xl"
            />
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-white/60">Honest by design</p>
            <h2 id="limits" className="mt-2 text-xl font-semibold tracking-tight text-white">
              What it does not do
            </h2>
            <ul className="mt-5 flex flex-col gap-3">
              {doesNot.map((t) => (
                <li key={t} className="flex gap-3 text-sm leading-6 text-white/85">
                  <X aria-hidden className="mt-0.5 size-4 shrink-0 text-[#ffb4ab]" strokeWidth={2} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass rounded-sheet p-6 sm:p-7">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Stay safe</p>
            <h2 id="never" className="mt-2 text-xl font-semibold tracking-tight text-text">
              Never enter or upload
            </h2>
            <ul className="mt-5 grid grid-cols-2 gap-2.5">
              {never.map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-control border border-border bg-bg/70 px-3 py-2 text-sm text-text">
                  <X aria-hidden className="size-4 shrink-0 text-danger" strokeWidth={1.75} />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-6 text-text-muted">
              Do not upload passwords, PINs, OTPs, full card details or bank login information.
            </p>
          </div>
        </section>

        <section id="provenance" aria-labelledby="provenance" className="grid scroll-mt-28 gap-4 py-12 md:grid-cols-2">
          <div className="surface-card rounded-sheet p-6 sm:p-7">
            <h2 id="provenance" className="text-xl font-semibold tracking-tight text-text">
              Every detail says where it came from
            </h2>
            <ul className="mt-5 flex flex-col gap-3">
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
            <p className="mt-4 flex gap-2 text-sm leading-6 text-text-muted">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} />
              AI-assisted information may be incomplete. Review extracted details and check the cited official source.
            </p>
          </div>

          <div className="glass-ink relative flex flex-col justify-between gap-6 overflow-hidden rounded-sheet p-6 sm:p-7">
            <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-accent/25 blur-3xl" />
            <div className="relative">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-white/60">Start now</p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">
                A clear next step when you need it most.
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/80">
                Write down what happened. Keep what matters. Move through the checklist at your own pace, through the
                official channels.
              </p>
            </div>
            <div className="relative flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-white/25 bg-bg px-4 text-sm font-medium text-primary shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)] transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-surface-2"
              >
                <Sparkles aria-hidden className="size-4" strokeWidth={1.75} />
                Create a free account
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-white/20 px-4 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
