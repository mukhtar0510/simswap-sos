import { ExternalLink, TriangleAlert } from "lucide-react";
import type { SourceCitation as SourceCitationData } from "@/types/domain";
import { sourceStatusLabels } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { ProvenanceTag } from "./ProvenanceTag";

/** Source beside guidance: issuer, title, last-checked date, status. Needs-review sources are amber. */
export function SourceCitation({ citation, compact }: { citation: SourceCitationData; compact?: boolean }) {
  const review = citation.source_status !== "current";
  return (
    <div className="flex flex-col gap-1.5 rounded-control border border-ink-700 bg-ink-900 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {!review && <ProvenanceTag provenance="official_source" />}
        <span
          className={
            review
              ? "inline-flex items-center gap-1 rounded-control border border-warning-400/50 bg-warning-950 px-2 py-0.5 text-xs font-medium text-warning-400"
              : "text-xs text-ink-300"
          }
        >
          {review && <TriangleAlert aria-hidden className="size-3.5" strokeWidth={1.75} />}
          {sourceStatusLabels[citation.source_status]}
        </span>
      </div>
      <p className="text-xs text-ink-300">{citation.organization}</p>
      <a
        href={citation.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-start gap-1.5 font-medium text-signal-400 underline-offset-2 hover:underline"
      >
        <span>{citation.title}</span>
        <ExternalLink aria-hidden className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {citation.section && <p className="text-xs text-ink-300">Section: {citation.section}</p>}
      {!compact && citation.excerpt && <p className="text-ink-200">{citation.excerpt}</p>}
      <p className="font-mono text-xs text-ink-400">Last checked {formatDate(citation.last_checked_at)}</p>
    </div>
  );
}
