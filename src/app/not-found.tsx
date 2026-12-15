import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-6">
      <Brand className="mb-16 self-start" />
      <main id="main" className="flex flex-col items-start gap-4">
        <p className="font-mono text-sm text-text-muted">404</p>
        <h1 className="text-xl font-semibold text-text">We could not find that page</h1>
        <p className="text-sm text-text-muted">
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
