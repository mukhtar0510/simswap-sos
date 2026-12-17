import { FileCheck2, ListChecks, ShieldCheck } from "lucide-react";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { TiltCard } from "@/components/TiltCard";

/**
 * The landing hero's case file, shown in 3D: a white card over a green and an ink layer,
 * with two labels floating in front. It turns under the mouse. Fictional example data
 * only, and the caption says so.
 */
export function HeroVisual() {
  return (
    <figure className="hero-stage mx-auto w-full max-w-md px-3 pb-8 pt-6 sm:px-6">
      <TiltCard max={10} className="hero-tilt">
        <div aria-hidden className="hero-layer hero-layer-ink" />
        <div aria-hidden className="hero-layer hero-layer-accent" />

        <div className="hero-chip -left-3 -top-4 flex items-center gap-2 rounded-card px-3 py-2 sm:-left-8">
          <span className="flex size-7 items-center justify-center rounded-control bg-accent-soft text-accent-strong">
            <ShieldCheck aria-hidden className="size-4" strokeWidth={1.75} />
          </span>
          <span className="text-xs font-medium text-text">Evidence kept private</span>
        </div>
        <div className="hero-chip -bottom-5 -right-2 flex items-center gap-2 rounded-card px-3 py-2 sm:-right-8">
          <span className="flex size-7 items-center justify-center rounded-control bg-prov-ai-soft text-prov-ai">
            <ListChecks aria-hidden className="size-4" strokeWidth={1.75} />
          </span>
          <span className="text-xs font-medium text-text">Each next step is cited</span>
        </div>

        <div className="surface-card relative rounded-sheet p-5">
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

          <div className="mt-4 h-2 overflow-hidden rounded-control bg-surface-2" aria-hidden>
            <div className="progress-fill h-full w-1/3 rounded-control" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <ProvenanceTag provenance="reported" />
            <ProvenanceTag provenance="official_source" />
            <ProvenanceTag provenance="ai_suggestion" />
          </div>
        </div>
      </TiltCard>
      <figcaption className="mt-12 px-1 text-xs leading-5 text-text-subtle">
        Example layout. A report is based on what you provide and does not confirm a SIM replacement.
      </figcaption>
    </figure>
  );
}
