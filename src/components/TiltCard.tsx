import { cn } from "@/lib/utils";

/**
 * A plain wrapper kept for existing markup. The 3D tilt and glare were removed when
 * the UI moved to flat colour; `max` is accepted and ignored.
 */
export function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
}) {
  return <div className={cn("relative", className)}>{children}</div>;
}
