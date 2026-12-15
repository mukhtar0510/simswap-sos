import { Suspense } from "react";
import { Brand } from "@/components/Brand";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/SiteFooter";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <div className="flex min-h-screen flex-col">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
          <Brand className="mb-8 self-start" />
          <main id="main" className="flex-1">
            <Suspense fallback={<p role="status" className="text-sm text-text-muted">Loading…</p>}>{children}</Suspense>
          </main>
        </div>
        <SiteFooter />
      </div>
    </Providers>
  );
}
