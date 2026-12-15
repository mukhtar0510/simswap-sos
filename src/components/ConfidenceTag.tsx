import type { Confidence } from "@/types/domain";
import { confidenceLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const filled: Record<Confidence, number> = { high: 3, medium: 2, low: 1 };

/** Three-step meter plus the word. Low confidence is amber (needs a closer look). */
export function ConfidenceTag({ confidence, className }: { confidence: Confidence; className?: string }) {
  const low = confidence === "low";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs whitespace-nowrap",
        low ? "text-warning" : "text-text-muted",
        className,
      )}
    >
      <span aria-hidden className="flex items-end gap-0.5">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={cn(
              "w-1 rounded-sm",
              n === 1 ? "h-1.5" : n === 2 ? "h-2.5" : "h-3.5",
              n <= filled[confidence] ? (low ? "bg-warning" : "bg-text-muted") : "bg-border-strong",
            )}
          />
        ))}
      </span>
      {confidenceLabels[confidence]}
    </span>
  );
}
