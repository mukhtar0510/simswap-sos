import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  FileSearch,
  ImageUp,
  ListChecks,
  LockKeyhole,
  MessageSquareText,
  Paperclip,
  Pencil,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { FlashNotice } from "@/components/FlashNotice";
import { HeroVisual } from "@/components/HeroVisual";
import { SiteFooter } from "@/components/SiteFooter";
import { DemoWalkthrough } from "@/components/home/DemoWalkthrough";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AI_NOTICE, UPLOAD_WARNING } from "@/lib/copy";
import { isDemoMode } from "@/lib/supabase/config";

const doesNot = [
  "Detect a SIM swap. It only knows what you tell it.",
  "Reverse a SIM swap or get your number back.",
  "Freeze accounts or change anything on your behalf.",
  "Contact your provider, bank or regulator for you.",
  "Promise any outcome or response time.",
];

const never = ["Passwords", "PINs", "One-time codes (OTPs)", "BVN", "Full card numbers", "Bank login details"];

const uploadPoints = [
  {
    icon: ImageUp,
    title: "Screenshots, PDFs and text files",
    text: "Add chats, provider SMS messages, emails, letters or notes. PNG, JPEG, WebP, PDF and TXT are accepted.",
  },
  {
    icon: Upload,
    title: "Three ways to add a file",
    text: "Drag and drop, choose a file, or paste a copied screenshot with Ctrl+V or Cmd+V. You can also type a note.",
  },
  {
    icon: Paperclip,
    title: "Built for phone screenshots",
    text: "Each file can be up to 4 MB, with up to 25 items per case. Large images are shrunk in your browser before upload.",
  },
  {
    icon: FileSearch,
    title: "AI reads it. You decide.",
    text: "AI pulls out details such as provider, date and reference number. Each one is marked Read by AI until you accept, change or reject it.",
  },
  {
    icon: LockKeyhole,
    title: "Private to your account",
    text: "Files go to private storage. Only you can open them, after a sign-in check. Delete any file at any time.",
  },
];

export default function Home() {
  const demo = isDemoMode();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="site-header glass-strong mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-sheet border-border px-4 py-2 shadow-menu">
          <Brand />
          <nav aria-label="Page sections" className="hidden items-center gap-0.5 lg:flex">
            <Link
              href="#how-it-works"
              className="rounded-control px-2.5 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              How it works
            </Link>
            <Link
              href="#image-upload"
              className="rounded-control px-2.5 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              Image uploads
            </Link>
            <Link
              href="#provenance"
              className="rounded-control px-2.5 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              Where details come from
            </Link>
            <Link
              href="#safety"
              className="rounded-control px-2.5 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              Safety
            </Link>
            <Link
              href="/faq"
              className="rounded-control px-2.5 py-2 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              FAQ
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/office/login"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-2.5 text-sm text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              <Building2 aria-hidden className="size-4" strokeWidth={1.75} />
              <span className="sm:hidden">Staff</span>
              <span className="hidden sm:inline">Office staff</span>
            </Link>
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
            <Badge
              variant="outline"
              className="gap-2 rounded-full border-accent-border bg-accent-soft px-3 py-1.5 font-mono text-xs text-accent-strong"
            >
              <span className="pulse-dot inline-block size-1.5 rounded-full bg-accent" aria-hidden />
              For people in Nigeria
            </Badge>
            <h1 className="max-w-2xl text-balance text-2xl font-semibold leading-[1.1] tracking-tight text-text sm:text-[2.75rem]">
              If your SIM may have been replaced,{" "}
              <span className="text-accent-strong">keep your response in one place.</span>
            </h1>
            <p className="max-w-prose text-base leading-7 text-text-muted">
              SIMSwap SOS is a workspace for the hours and days after. Write down what happened, upload screenshots and
              let AI read them for you, check every detail, follow a short checklist, and prepare complaints that you
              send yourself through the official channel.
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
                {demo && (
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent-strong underline-offset-4 hover:underline"
                  >
                    Try the demo with fictional data
                  </Link>
                )}
              </div>
              <p className="flex items-start gap-2 text-sm text-text-muted">
                <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} />
                Your records are private to your account. Starting a record takes a few minutes, and you can add more
                later.
              </p>
            </div>
          </div>

          <div className="animate-rise [animation-delay:120ms]">
            <HeroVisual />
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how" className="scroll-mt-28 py-12">
          <div className="mb-7 flex max-w-3xl flex-col gap-2">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Step by step</p>
            <h2 id="how" className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
              How the app works
            </h2>
            <p className="text-sm leading-6 text-text-muted">
              Click a step to see what each screen shows. The same path works for a suspected swap, a lost phone or a
              confusing network problem. You move at your own pace.
            </p>
          </div>
          <DemoWalkthrough />
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-sm leading-6 text-text-muted">
              {demo
                ? "Demo mode runs in your browser with fictional data. No account is needed, and nothing leaves this device."
                : "Create a free account to start a private record. You can edit or delete it at any time."}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {demo ? (
                <Link href="/login" className={buttonClasses("primary", "px-4")}>
                  Open the demo
                  <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
                </Link>
              ) : (
                <Link href="/signup" className={buttonClasses("primary", "px-4")}>
                  Create a free account
                </Link>
              )}
              <Link
                href="/faq"
                className="inline-flex min-h-11 items-center text-sm font-medium text-accent-strong underline-offset-4 hover:underline"
              >
                Read the FAQ
              </Link>
            </div>
          </div>
        </section>

        <section id="image-upload" aria-labelledby="upload" className="scroll-mt-28 py-12">
          <div className="surface-card overflow-hidden rounded-sheet">
            <div className="grid gap-0 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex flex-col gap-5 p-6 sm:p-8">
                <div className="flex flex-col gap-2">
                  <Badge
                    variant="outline"
                    className="w-fit gap-1.5 rounded-full border-accent-border bg-accent-soft text-accent-strong"
                  >
                    <ImageUp aria-hidden className="size-3.5" strokeWidth={1.75} />
                    Image and file uploads
                  </Badge>
                  <h2 id="upload" className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
                    Upload a screenshot. AI reads the text. You check the details.
                  </h2>
                  <p className="text-sm leading-6 text-text-muted">
                    You do not need to copy and paste long messages by hand. Add the chat screenshot or provider email,
                    and AI pulls out the useful details for you to check.
                  </p>
                </div>

                <ul className="flex flex-col gap-4">
                  {uploadPoints.map((point) => (
                    <li key={point.title} className="flex gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-control border border-accent-border bg-accent-soft text-accent-strong">
                        <point.icon aria-hidden className="size-4" strokeWidth={1.75} />
                      </span>
                      <div>
                        <h3 className="text-sm font-medium text-text">{point.title}</h3>
                        <p className="mt-0.5 text-sm leading-6 text-text-muted">{point.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <Alert variant="warning" role="note">
                  <ShieldCheck aria-hidden />
                  <AlertTitle className="line-clamp-none">Before you upload</AlertTitle>
                  <AlertDescription>{UPLOAD_WARNING}</AlertDescription>
                </Alert>

                {demo && (
                  <p className="text-xs leading-5 text-text-muted">
                    In demo mode, files stay in this browser. The local demo AI saves the file but does not read text
                    from images.
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-center gap-4 border-t border-border bg-surface/70 p-6 sm:p-8 lg:border-l lg:border-t-0">
                <div className="rounded-card border border-border bg-card p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">1 · Add file</p>
                    <ProvenanceTag provenance="reported" label="Added by you" />
                  </div>
                  <div className="mt-3 flex items-center gap-3 rounded-control border border-dashed border-control-border bg-bg/70 p-3">
                    <MessageSquareText aria-hidden className="size-5 shrink-0 text-accent-strong" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-text">provider-sms.png</p>
                      <p className="text-xs text-text-muted">Screenshot · added just now</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center text-text-muted" aria-hidden>
                  <ArrowRight className="size-4 rotate-90 lg:rotate-0" strokeWidth={1.75} />
                </div>

                <div className="rounded-card border border-border bg-card p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
                      2 · AI reads the file
                    </p>
                    <ProvenanceTag provenance="extracted" />
                  </div>
                  <ul className="mt-3 flex flex-col gap-2 text-sm">
                    <li className="flex items-center justify-between gap-2 rounded-control border border-border bg-bg/70 px-3 py-2">
                      <span className="text-text-muted">Provider</span>
                      <span className="font-medium text-text">MTN</span>
                    </li>
                    <li className="flex items-center justify-between gap-2 rounded-control border border-border bg-bg/70 px-3 py-2">
                      <span className="text-text-muted">Reference</span>
                      <span className="font-mono text-xs font-medium text-text">SIM-4821</span>
                    </li>
                  </ul>
                  <p className="mt-3 text-xs leading-5 text-text-muted">
                    AI-read details can be wrong. Accept, change or reject each one in the case file.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <Bot aria-hidden className="size-4 shrink-0 text-accent-strong" strokeWidth={1.75} />
                  3 · You check the details and decide what to use.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="safety" aria-labelledby="limits" className="grid scroll-mt-28 gap-4 py-12 md:grid-cols-[1.05fr_1fr]">
          <div className="glass-ink relative overflow-hidden rounded-sheet p-6 sm:p-7">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/25 blur-3xl"
            />
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-white/70">Honest by design</p>
            <h2 id="limits" className="mt-2 text-xl font-semibold tracking-tight text-white">
              What it does not do
            </h2>
            <ul className="mt-5 flex flex-col gap-3">
              {doesNot.map((t) => (
                <li key={t} className="flex gap-3 text-sm leading-6 text-white/90">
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
                <li
                  key={t}
                  className="flex items-center gap-2 rounded-control border border-border bg-bg/80 px-3 py-2 text-sm text-text"
                >
                  <X aria-hidden className="size-4 shrink-0 text-danger" strokeWidth={1.75} />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-6 text-text-muted">
              Do not upload passwords, PINs, OTPs, full card details or bank login information. If you add one by
              mistake, delete that file.
            </p>
          </div>
        </section>

        <section id="provenance" aria-labelledby="provenance-heading" className="grid scroll-mt-28 gap-4 py-12 md:grid-cols-[1.05fr_0.95fr]">
          <div className="surface-card rounded-sheet p-6 sm:p-7">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Clear labels</p>
            <h2 id="provenance-heading" className="mt-2 text-xl font-semibold tracking-tight text-text">
              Every detail says where it came from
            </h2>
            <p className="mt-2 text-sm leading-6 text-text-muted">
              Each item in your case shows a label with an icon and text. You always know what you typed, what AI
              generated, what you changed and what comes from an official source.
            </p>
            <ul className="mt-5 flex flex-col gap-4">
              <li className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
                <ProvenanceTag provenance="reported" className="shrink-0" />
                <span className="text-sm leading-6 text-text-muted">
                  <strong className="font-medium text-text">You typed it.</strong> Your own words, dates and details.
                </span>
              </li>
              <li className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
                <ProvenanceTag provenance="extracted" className="shrink-0" />
                <span className="text-sm leading-6 text-text-muted">
                  <strong className="font-medium text-text">AI read it from your file.</strong> Check it before you rely
                  on it. You can accept, change or reject it.
                </span>
              </li>
              <li className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
                <ProvenanceTag provenance="reported" label="Changed by you" icon={Pencil} className="shrink-0" />
                <span className="text-sm leading-6 text-text-muted">
                  <strong className="font-medium text-text">You corrected it.</strong> The item stays marked so you can
                  see the AI value and your change.
                </span>
              </li>
              <li className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
                <ProvenanceTag provenance="official_source" className="shrink-0" />
                <span className="text-sm leading-6 text-text-muted">
                  <strong className="font-medium text-text">Taken from a cited official page.</strong> Open the source to
                  check it yourself.
                </span>
              </li>
              <li className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
                <ProvenanceTag provenance="ai_suggestion" className="shrink-0" />
                <span className="text-sm leading-6 text-text-muted">
                  <strong className="font-medium text-text">Generated by AI.</strong> A summary, checklist step or
                  complaint draft. It can be incomplete or wrong.
                </span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-4">
            <Alert variant="info" role="note">
              <Bot aria-hidden />
              <AlertTitle>AI helps you organize. It does not decide for you.</AlertTitle>
              <AlertDescription>{AI_NOTICE}</AlertDescription>
            </Alert>

            <div className="glass-ink relative flex flex-1 flex-col justify-between gap-6 overflow-hidden rounded-sheet p-6 sm:p-7">
              <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-accent/25 blur-3xl" />
              <div className="relative">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-white/70">Start now</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">
                  A clear next step when you need it most.
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/85">
                  Write down what happened. Keep what matters. Move through the checklist at your own pace, through the
                  official channels.
                </p>
              </div>
              <div className="relative flex flex-wrap items-center gap-3">
                <Link
                  href={demo ? "/login" : "/signup"}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-white/25 bg-bg px-4 text-sm font-medium text-primary shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)] transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-surface-2"
                >
                  {demo ? "Open the demo" : "Create a free account"}
                  <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href={demo ? "/signup" : "/login"}
                  className="inline-flex min-h-11 items-center justify-center rounded-control border border-white/30 px-4 text-sm font-medium text-white transition-colors hover:bg-white/10"
                >
                  {demo ? "Create an account" : "Sign in"}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="limits-check" className="surface-card flex flex-col gap-4 rounded-sheet p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="max-w-2xl">
            <h2 id="limits-check" className="text-lg font-semibold tracking-tight text-text">
              Clear about what it can and cannot do
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              SIMSwap SOS does not detect or reverse a SIM swap, and it does not promise recovery. It helps you keep
              records, check AI output and act through official channels.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Check aria-hidden className="size-4 text-accent-strong" strokeWidth={1.75} />
            <Link href="/faq" className={buttonClasses("secondary", "px-4")}>
              <ListChecks aria-hidden className="size-4" strokeWidth={1.75} />
              Read the FAQ
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
