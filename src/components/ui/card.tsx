import { cn } from "@/lib/utils";

export function Card({
  className,
  as: Tag = "div",
  ...props
}: React.ComponentProps<"div"> & { as?: "div" | "section" | "article" | "li" }) {
  return <Tag className={cn("rounded-card border border-border bg-bg shadow-card p-4 sm:p-5", className)} {...(props as object)} />;
}

export function SectionTitle({
  children,
  action,
  as: Tag = "h2",
  className,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex flex-wrap items-center justify-between gap-2", className)}>
      <Tag className="text-lg font-semibold text-text">{children}</Tag>
      {action}
    </div>
  );
}
