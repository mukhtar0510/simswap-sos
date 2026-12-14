import { Bot, Cog, FileSearch, Landmark, UserRound, type LucideIcon } from "lucide-react";
import type { Provenance } from "@/types/domain";
import { provenanceLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const style: Record<Provenance, { icon: LucideIcon; cls: string }> = {
  reported: { icon: UserRound, cls: "border-ink-600 text-prov-reported" },
  extracted: { icon: FileSearch, cls: "border-warning-400/50 bg-warning-950 text-prov-extracted" },
  official_source: { icon: Landmark, cls: "border-success-400/50 bg-success-950 text-prov-official" },
  ai_suggestion: { icon: Bot, cls: "border-signal-500/50 bg-signal-950 text-prov-ai" },
  system: { icon: Cog, cls: "border-ink-600 text-ink-300" },
};

/** Says where a piece of information came from. Always shown with a text label. */
export function ProvenanceTag({ provenance, className }: { provenance: Provenance; className?: string }) {
  const { icon: Icon, cls } = style[provenance];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-control border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        cls,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" strokeWidth={1.75} />
      {provenanceLabels[provenance]}
    </span>
  );
}
