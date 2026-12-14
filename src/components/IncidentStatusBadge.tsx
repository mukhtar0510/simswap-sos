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
  draft: { icon: FileText, cls: "border-ink-600 text-ink-200" },
  submitted: { icon: CircleDot, cls: "border-signal-500/50 bg-signal-950 text-signal-400" },
  analyzing: { icon: Loader2, cls: "border-signal-500/50 bg-signal-950 text-signal-400" },
  action_required: { icon: CircleAlert, cls: "border-danger-500/50 bg-danger-950 text-danger-500" },
  in_progress: { icon: CircleDot, cls: "border-signal-500/50 bg-signal-950 text-signal-400" },
  awaiting_response: { icon: Hourglass, cls: "border-warning-400/50 bg-warning-950 text-warning-400" },
  resolved: { icon: CircleCheck, cls: "border-success-400/50 bg-success-950 text-success-400" },
  closed: { icon: Archive, cls: "border-ink-600 text-ink-300" },
  failed_analysis: { icon: TriangleAlert, cls: "border-warning-400/50 bg-warning-950 text-warning-400" },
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
