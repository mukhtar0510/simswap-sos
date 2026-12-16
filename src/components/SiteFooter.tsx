import Link from "next/link";
import { cn } from "@/lib/utils";

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-border/80 px-4 py-8 text-center text-xs text-text-muted", className)}>
      <nav aria-label="Footer" className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1">
        <Link href="/privacy" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          Privacy Policy
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          Terms of Use
        </Link>
        <Link href="/faq" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          FAQ
        </Link>
        <Link href="/office/login" className="inline-flex min-h-11 items-center text-accent-strong underline-offset-2 hover:underline">
          SIM office staff sign in
        </Link>
      </nav>
      <p className="mx-auto max-w-prose leading-5">
        SIMSwap SOS organizes information. It is not legal advice and is not affiliated with any provider, bank or
        regulator.
      </p>
    </footer>
  );
}
