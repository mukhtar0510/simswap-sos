import { ListChecks, ShieldCheck, FileCheck2 } from "lucide-react";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { TiltCard } from "@/components/TiltCard";

/**
 * Decorative 3D "case file" stack for the landing hero. Fictional example data
 * only — the card is labelled as an example layout.
 */
export function HeroVisual() {
  return (
    <div className="hero-visual relative mx-auto w-full max-w-sm px-2 py-6">
      {/* Signal rings */}
      <div className="hero-orbit" aria-hidden>
        <span className="hero-orbit-dot" />
      </div>

      {/* Back layer: soft depth shadow card */}
      <div
        aria-hidden
        className="absolute inset-x-8 top-8 bottom-4 rotate-[-4deg] rounded-sheet border border-accent-border/60 bg-accent-soft/50 blur-[0.3px]"
      />

      {/* Floating chips */}
      <div className="hero-float hero-float-b glass absolute -left-2 top-2 z-20 flex items-center gap-2 rounded-card px-3 py-2 sm:-left-8">
        <span className="flex size-7 items-center justify-center rounded-control bg-accent-soft text-accent-strong">
          <ShieldCheck aria-hidden className="size-4" strokeWidth={1.75} />
        </span>
        <span className="text-xs font-medium text-text">Evidence kept private</span>
      </div>
      <div className="hero-float glass absolute -right-2 bottom-10 z-20 flex items-center gap-2 rounded-card px-3 py-2 sm:-right-6">
        <span className="flex size-7 items-center justify-center rounded-control bg-prov-ai-soft text-prov-ai">
          <ListChecks aria-hidden className="size-4" strokeWidth={1.75} />
        </span>
        <span className="text-xs font-medium text-text">Next step, cited</span>
      </div>

      {/* Main tilted case-file card */}
      <TiltCard max={9} className="hero-card relative z-10">
        <div className="glass-strong rounded-sheet p-5 shadow-float">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[11px] tracking-wide text-text-subtle">CASE FILE (example layout)</p>
            <span className="pulse-dot inline-flex size-2 rounded-full bg-accent" aria-hidden />
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="font-mono text-2xl font-medium tracking-tight text-text">SOS-0000</p>
            <span className="inline-flex items-center gap-1 rounded-control border border-accent-border bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-strong">
              <FileCheck2 aria-hidden className="size-3.5" strokeWidth={1.75} />
              Record created
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-card border border-border bg-bg/70 p-3">
              <dt className="text-xs text-text-subtle">Confirmation</dt>
              <dd className="mt-0.5 text-text">Not confirmed by provider</dd>
            </div>
            <div className="rounded-card border border-border bg-bg/70 p-3">
              <dt className="text-xs text-text-subtle">Checklist</dt>
              <dd className="mt-0.5 font-mono text-text">2 of 6 done</dd>
            </div>
          </dl>

          <div className="mt-4 h-1.5 overflow-hidden rounded-control bg-surface-2">
            <div className="progress-fill h-full w-1/3 rounded-control" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <ProvenanceTag provenance="reported" />
            <ProvenanceTag provenance="official_source" />
            <ProvenanceTag provenance="ai_suggestion" />
          </div>

          <p className="mt-4 border-t border-border pt-3 text-xs leading-5 text-text-muted">
            This report is based on the information you provide. It does not independently confirm a SIM replacement.
          </p>
        </div>
      </TiltCard>
    </div>
  );
}
