"use client";

import { useEffect, useState } from "react";
import { CircleCheck, X } from "lucide-react";
import { takeFlash, type FlashKey } from "@/lib/auth";

const MESSAGES: Record<FlashKey, string> = {
  password_updated: "Your password was updated.",
  account_deleted: "Your account and all its data were deleted.",
  email_confirmed: "Your email was confirmed.",
};

/** Shows a one-time message set before a redirect. Reads sessionStorage after mount, so it needs no Suspense. */
export function FlashNotice() {
  const [key, setKey] = useState<FlashKey | null>(null);

  useEffect(() => {
    // Reads sessionStorage, which only exists in the browser, so it has to happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKey(takeFlash());
  }, []);

  if (!key) return null;
  return (
    <div
      role="status"
      className="mx-auto flex w-full max-w-5xl animate-rise items-start gap-2 border-b border-success-border bg-success-soft/90 px-4 py-3 text-sm text-success backdrop-blur sm:px-6"
    >
      <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <p className="flex-1">{MESSAGES[key]}</p>
      <button
        type="button"
        onClick={() => setKey(null)}
        aria-label="Dismiss message"
        className="-m-2 flex size-11 items-center justify-center rounded-control hover:bg-bg/60"
      >
        <X aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
