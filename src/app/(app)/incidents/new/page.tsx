import type { Metadata } from "next";
import { IncidentForm } from "@/components/IncidentForm";

export const metadata: Metadata = { title: "New incident" };

export default function NewIncidentPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="glass relative animate-rise overflow-hidden rounded-sheet p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">New record</p>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-text sm:text-2xl">Start an incident record</h1>
          <p className="mt-2 text-sm leading-6 text-text-muted">
            Write down what you know. It does not need to be complete, and nothing here is sent to your provider.
          </p>
        </div>
      </div>
      <IncidentForm />
    </div>
  );
}
