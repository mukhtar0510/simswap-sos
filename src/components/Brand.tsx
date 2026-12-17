import Link from "next/link";
import { cn } from "@/lib/utils";

/** SIM-card outline with a chip. A mark for the product name; it makes no claim about protection. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6 text-accent", className)}
    >
      <path d="M8 2.75h6.5L19.25 7.5v12.75a1.75 1.75 0 0 1-1.75 1.75h-9.5a1.75 1.75 0 0 1-1.75-1.75V4.5A1.75 1.75 0 0 1 8 2.75Z" />
      <rect x="8.75" y="11" width="6.5" height="6" rx="1" fill="currentColor" fillOpacity="0.15" />
      <path d="M8.75 14h6.5M12 11v6" />
    </svg>
  );
}

export function Brand({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-control font-semibold text-text", className)}>
      <BrandMark />
      <span>
        SIMSwap <span className="font-mono text-accent-strong">SOS</span>
      </span>
    </Link>
  );
}
