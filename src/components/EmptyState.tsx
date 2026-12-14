import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-card border border-dashed border-ink-600 p-5",
        className,
      )}
    >
      {icon && <div className="text-ink-400">{icon}</div>}
      <h3 className="text-base font-semibold text-ink-50">{title}</h3>
      {children && <div className="max-w-prose text-sm text-ink-300">{children}</div>}
      {action}
    </div>
  );
}
