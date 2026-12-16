import { TriangleAlert } from "lucide-react";

export const LEGAL_UPDATED = "2026-12-16";

export function LegalPage({
  title,
  intro,
  eyebrow = "Legal",
  draft = true,
  children,
}: {
  title: string;
  intro: string;
  eyebrow?: string;
  draft?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article className="flex flex-col gap-7">
      <header className="flex flex-col gap-3">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">{eyebrow}</p>
        <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">{title}</h1>
        <p className="font-mono text-sm text-text-muted">Last updated: {LEGAL_UPDATED}</p>
        {draft && (
          <p
            role="note"
            className="flex items-start gap-2 rounded-control border border-warning-border bg-warning-soft px-3 py-2 text-sm text-warning"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            Draft — have this reviewed before public launch.
          </p>
        )}
        <p className="text-base leading-7 text-text">{intro}</p>
      </header>
      <div className="flex flex-col gap-7">{children}</div>
    </article>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border/80 pt-5">
      <h2 className="text-lg font-semibold text-text">{title}</h2>
      <div className="flex flex-col gap-2 text-sm leading-6 text-text-muted [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-medium [&_strong]:text-text">
        {children}
      </div>
    </section>
  );
}
