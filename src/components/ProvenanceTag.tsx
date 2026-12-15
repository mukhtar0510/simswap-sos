import { Bot, Cog, FileSearch, Landmark, UserRound, type LucideIcon } from "lucide-react";
import type { Provenance } from "@/types/domain";
import { provenanceLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const style: Record<Provenance, { icon: LucideIcon; cls: string }> = {
  reported: { icon: UserRound, cls: "border-border-strong bg-prov-reported-soft text-prov-reported" },
  extracted: { icon: FileSearch, cls: "border-warning-border bg-prov-extracted-soft text-prov-extracted" },
  official_source: { icon: Landmark, cls: "border-accent-border bg-prov-official-soft text-prov-official" },
  ai_suggestion: { icon: Bot, cls: "border-prov-ai/30 bg-prov-ai-soft text-prov-ai" },
  system: { icon: Cog, cls: "border-border-strong text-text-muted" },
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
