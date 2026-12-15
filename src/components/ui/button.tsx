import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover border border-transparent",
  secondary: "bg-bg text-text hover:bg-surface-2 border border-border-strong",
  ghost: "bg-transparent text-text hover:bg-surface-2 border border-transparent",
  danger: "bg-bg text-danger hover:bg-danger-soft border border-danger",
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
