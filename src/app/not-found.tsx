import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Brand } from "@/components/Brand";
import { buttonClasses } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-6">
      <div className="mb-12 flex items-center justify-between gap-3">
        <Brand />
        <ThemeToggle />
      </div>
      <main id="main" className="glass-strong flex animate-rise flex-col items-start gap-4 rounded-sheet p-6 shadow-float">
        <span className="flex size-11 items-center justify-center rounded-card bg-accent-soft text-accent-strong">
          <Compass aria-hidden className="size-6" strokeWidth={1.75} />
        </span>
        <p className="font-mono text-sm text-text-muted">404</p>
        <h1 className="text-xl font-semibold tracking-tight text-text">We could not find that page</h1>
        <p className="text-sm leading-6 text-text-muted">
          The address may be mistyped, or the page may have moved. Your records are not affected.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard" className={buttonClasses("primary")}>
            Go to dashboard
          </Link>
          <Link href="/" className={buttonClasses("secondary")}>
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}
