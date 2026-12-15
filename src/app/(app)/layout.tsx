"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/providers";
import { useAuth } from "@/lib/auth";

function Gate({ children }: { children: React.ReactNode }) {
  const { session, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !session) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [isLoading, session, router, pathname]);

  if (isLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-text-muted" role="status">
        Loading…
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <Suspense fallback={<div role="status" className="p-6 text-sm text-text-muted">Loading…</div>}>
        <Gate>{children}</Gate>
      </Suspense>
    </Providers>
  );
}
