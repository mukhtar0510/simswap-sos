"use client";

import Link from "next/link";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-start justify-center gap-4 px-4 py-10">
      <div className="glass-strong flex w-full animate-rise flex-col items-start gap-4 rounded-sheet p-6 shadow-float">
        <span className="flex size-11 items-center justify-center rounded-card bg-danger-soft text-danger">
          <TriangleAlert aria-hidden className="size-6" strokeWidth={1.75} />
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-text">Something went wrong</h1>
        <p className="text-sm leading-6 text-text-muted">
          This page could not load. Your records are not affected. Try again, and if it keeps happening, come back in a
          few minutes.
        </p>
        {error.digest && <p className="font-mono text-xs text-text-subtle">Reference: {error.digest}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => retry()}>
            Try again
          </Button>
          <Link href="/" className={buttonClasses("secondary")}>
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
