"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { PlayCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { safeNext, startDemoSession } from "@/lib/auth";
import { qk } from "@/lib/api/hooks";

/** Shown instead of live auth forms when Supabase is not configured. */
export function DemoNotice({ next }: { next?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  function continueDemo() {
    startDemoSession();
    qc.invalidateQueries({ queryKey: qk.session });
    router.replace(safeNext(next));
  }
  return (
    <div className="flex flex-col gap-3 rounded-card border border-warning-border bg-warning-soft/80 p-4">
      <p className="text-sm leading-6 text-text">
        Accounts are not set up in this environment, so sign-in is off. You can still try the full flow with fictional
        demo data that stays in this browser.
      </p>
      <button type="button" onClick={continueDemo} className={buttonClasses("primary", "self-start")}>
        <PlayCircle aria-hidden className="size-4" strokeWidth={1.75} />
        Continue with demo data (fictional)
      </button>
    </div>
  );
}
