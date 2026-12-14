import Link from "next/link";
import { Suspense } from "react";
import { LifeBuoy } from "lucide-react";
import { Providers } from "@/components/providers";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-6">
        <Link href="/" className="mb-8 flex items-center gap-2 font-semibold text-ink-50">
          <LifeBuoy aria-hidden className="size-5 text-signal-400" strokeWidth={1.75} />
          SIMSwap <span className="font-mono text-signal-400">SOS</span>
        </Link>
        <main className="flex-1">
          <Suspense fallback={<p role="status" className="text-sm text-ink-300">Loading…</p>}>{children}</Suspense>
        </main>
      </div>
    </Providers>
  );
}
