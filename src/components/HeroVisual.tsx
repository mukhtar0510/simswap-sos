import { FileCheck2, ListChecks, ShieldCheck } from "lucide-react";
import { ProvenanceTag } from "@/components/ProvenanceTag";

/**
 * A flat preview of a case file for the landing hero. Fictional example data only,
 * and the card says so.
 */
export function HeroVisual() {
  return (
    <figure className="mx-auto w-full max-w-md">
      <div className="surface-card rounded-sheet p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] tracking-wide text-text-subtle">CASE FILE · EXAMPLE</p>
          <span className="inline-flex items-center gap-1 rounded-control border border-accent-border bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-strong">
            <FileCheck2 aria-hidden className="size-3.5" strokeWidth={1.75} />
            Record created
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-medium tracking-tight text-text">SOS-0000</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-card bg-surface p-3">
            <dt className="text-xs text-text-subtle">Confirmation</dt>
            <dd className="mt-0.5 text-text">Not confirmed by provider</dd>
          </div>
          <div className="rounded-card bg-surface p-3">
            <dt className="text-xs text-text-subtle">Checklist</dt>
            <dd className="mt-0.5 font-mono text-text">2 of 6 done</dd>
          </div>
        </dl>

        <div className="mt-4 h-1.5 overflow-hidden rounded-control bg-surface-2" aria-hidden>
          <div className="progress-fill h-full w-1/3 rounded-control" />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <ProvenanceTag provenance="reported" />
          <ProvenanceTag provenance="official_source" />
          <ProvenanceTag provenance="ai_suggestion" />
        </div>

        <ul className="mt-4 grid gap-2 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <li className="flex items-center gap-2 text-text-muted">
            <ShieldCheck aria-hidden className="size-4 shrink-0 text-accent-strong" strokeWidth={1.75} />
            Evidence kept private
          </li>
          <li className="flex items-center gap-2 text-text-muted">
            <ListChecks aria-hidden className="size-4 shrink-0 text-accent-strong" strokeWidth={1.75} />
            Each next step is cited
          </li>
        </ul>
      </div>
      <figcaption className="mt-2 px-1 text-xs leading-5 text-text-subtle">
        Example layout. A report is based on what you provide and does not confirm a SIM replacement.
      </figcaption>
    </figure>
  );
}
