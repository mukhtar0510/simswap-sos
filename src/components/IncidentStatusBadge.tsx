import {
  Archive,
  CircleAlert,
  CircleCheck,
  CircleDot,
  Hourglass,
  Loader2,
  TriangleAlert,
  FileText,
  type LucideIcon,
} from "lucide-react";
import type { IncidentStatus } from "@/types/domain";
import { statusLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const style: Record<IncidentStatus, { icon: LucideIcon; cls: string }> = {
  draft: { icon: FileText, cls: "border-border-strong text-text" },
  submitted: { icon: CircleDot, cls: "border-accent-border bg-accent-soft text-accent-strong" },
  analyzing: { icon: Loader2, cls: "border-accent-border bg-accent-soft text-accent-strong" },
  action_required: { icon: CircleAlert, cls: "border-danger-border bg-danger-soft text-danger" },
  in_progress: { icon: CircleDot, cls: "border-accent-border bg-accent-soft text-accent-strong" },
  awaiting_response: { icon: Hourglass, cls: "border-warning-border bg-warning-soft text-warning" },
  resolved: { icon: CircleCheck, cls: "border-success-border bg-success-soft text-success" },
  closed: { icon: Archive, cls: "border-border-strong text-text-muted" },
  failed_analysis: { icon: TriangleAlert, cls: "border-warning-border bg-warning-soft text-warning" },
};

export function IncidentStatusBadge({ status, className }: { status: IncidentStatus; className?: string }) {
  const { icon: Icon, cls } = style[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1 text-sm font-medium whitespace-nowrap",
        cls,
        className,
      )}
    >
      <Icon aria-hidden className={cn("size-4", status === "analyzing" && "animate-spin")} strokeWidth={1.75} />
      {statusLabels[status]}
    </span>
  );
}
