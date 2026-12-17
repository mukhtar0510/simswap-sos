import { Suspense } from "react";
import { Check } from "lucide-react";
import { Brand } from "@/components/Brand";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";

const points = [
  "Write down what happened, in your own words.",
  "Keep screenshots, messages and notes in one private place.",
  "Follow source-backed steps through official channels.",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <div className="flex min-h-screen flex-col">
        <div className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-center gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1fr_1fr] lg:py-12">
          <aside className="hidden flex-col gap-7 lg:flex">
            <div className="flex items-center justify-between">
              <Brand />
              <ThemeToggle />
            </div>
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Incident workspace</p>
              <h2 className="mt-3 max-w-md text-balance text-[2rem] font-semibold leading-tight tracking-tight text-text">
                Keep your response organized when your number is at risk.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-text-muted">
                Record the hours and days after a suspected SIM replacement in one place. Every detail is labelled with
                where it came from.
              </p>
            </div>
            <ul className="flex flex-col gap-2.5">
              {points.map((t) => (
                <li key={t} className="flex items-center gap-3 text-sm text-text">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                    <Check aria-hidden className="size-3.5" strokeWidth={2} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <p className="max-w-sm text-xs leading-5 text-text-subtle">
              SIMSwap SOS does not detect, reverse or block a SIM swap, and never contacts your provider or bank for you.
            </p>
          </aside>

          <div className="mx-auto flex w-full max-w-md flex-col gap-6">
            <div className="flex items-center justify-between lg:hidden">
              <Brand />
              <ThemeToggle />
            </div>
            <div className="surface-card relative overflow-hidden rounded-sheet p-5 sm:p-7">
              <main id="main" className="relative flex-1">
                <Suspense fallback={<p role="status" className="text-sm text-text-muted">Loading…</p>}>{children}</Suspense>
              </main>
            </div>
          </div>
        </div>
        <SiteFooter />
      </div>
    </Providers>
  );
}
