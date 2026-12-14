import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-signal-500 text-ink-950 hover:bg-signal-400 border border-transparent",
  secondary: "bg-ink-800 text-ink-100 hover:bg-ink-700 border border-ink-600",
  ghost: "bg-transparent text-ink-200 hover:bg-ink-800 border border-transparent",
  danger: "bg-transparent text-danger-500 hover:bg-danger-950 border border-danger-500",
};

export function buttonClasses(variant: Variant = "secondary", extra?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium",
    "transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    extra,
  );
}

export function Button({
  variant = "secondary",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, className)}
      {...props}
    >
      {loading && <Loader2 aria-hidden className="size-4 animate-spin" strokeWidth={1.75} />}
      {children}
    </button>
  );
}
