import { ExternalLink, TriangleAlert } from "lucide-react";
import type { SourceCitation as SourceCitationData } from "@/types/domain";
import { sourceStatusLabels } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { ProvenanceTag } from "./ProvenanceTag";

/** Source beside guidance: issuer, title, last-checked date, status. Needs-review sources are amber. */
export function SourceCitation({ citation, compact }: { citation: SourceCitationData; compact?: boolean }) {
  const review = citation.source_status !== "current";
  return (
    <div className="flex flex-col gap-1.5 rounded-card border border-border bg-bg/75 p-3 text-sm shadow-[0_1px_2px_rgb(14_22_38/0.04)]">
      <div className="flex flex-wrap items-center gap-2">
        {!review && <ProvenanceTag provenance="official_source" />}
        <span
          className={
            review
              ? "inline-flex items-center gap-1 rounded-control border border-warning-border bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning"
              : "text-xs text-text-muted"
          }
        >
          {review && <TriangleAlert aria-hidden className="size-3.5" strokeWidth={1.75} />}
          {sourceStatusLabels[citation.source_status]}
        </span>
      </div>
      <p className="text-xs text-text-muted">{citation.organization}</p>
      <a
        href={citation.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-start gap-1.5 font-medium text-accent-strong underline-offset-2 hover:underline"
      >
        <span>{citation.title}</span>
        <ExternalLink aria-hidden className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {citation.section && <p className="text-xs text-text-muted">Section: {citation.section}</p>}
      {!compact && citation.excerpt && <p className="text-text">{citation.excerpt}</p>}
      <p className="font-mono text-xs text-text-subtle">Last checked {formatDate(citation.last_checked_at)}</p>
    </div>
  );
}
