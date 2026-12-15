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
        "glass flex flex-col items-start gap-3 rounded-card border-dashed p-5 sm:p-6",
        className,
      )}
    >
      {icon && (
        <div className="flex size-11 items-center justify-center rounded-card bg-accent-soft text-accent-strong">{icon}</div>
      )}
      <h3 className="text-base font-semibold text-text">{title}</h3>
      {children && <div className="max-w-prose text-sm leading-6 text-text-muted">{children}</div>}
      {action}
    </div>
  );
}
