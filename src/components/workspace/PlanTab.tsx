"use client";

import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/EmptyState";
import { RecoveryActionCard } from "@/components/RecoveryActionCard";
import { useGeneratePlan, useUpdateAction } from "@/lib/api/hooks";
import { sortActions } from "@/lib/plan";
import { AI_NOTICE } from "@/lib/copy";
import type { IncidentDetail } from "@/types/domain";

export function PlanTab({ detail }: { detail: IncidentDetail }) {
  const id = detail.incident.id;
  const gen = useGeneratePlan(id);
  const update = useUpdateAction(id);
  const actions = sortActions(detail.actions);
  const done = actions.filter((a) => a.status === "completed").length;

  if (actions.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <EmptyState
          icon={<ListChecks aria-hidden className="size-6" strokeWidth={1.75} />}
          title="No recovery checklist yet"
          action={
            <Button variant="primary" loading={gen.isPending} onClick={() => gen.mutate()}>
              {gen.isPending ? "Building your checklist…" : "Generate recovery checklist"}
            </Button>
          }
        >
          A short list ordered by urgency. Steps that come from an official source show it. Steps that do not are labelled
          as general guidance. You do each step yourself.
        </EmptyState>
        {gen.error && <ErrorState error={gen.error} title="Could not build the checklist" onRetry={() => gen.mutate()} retrying={gen.isPending} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-sm text-ink-200" aria-live="polite">
          {done} of {actions.length} done
        </p>
        <div
          role="progressbar"
          aria-label="Checklist progress"
          aria-valuemin={0}
          aria-valuemax={actions.length}
          aria-valuenow={done}
          className="h-1.5 min-w-32 flex-1 overflow-hidden rounded-control bg-ink-700"
        >
          <div className="h-full bg-success-400 transition-[width] duration-200 ease-out" style={{ width: `${(done / actions.length) * 100}%` }} />
        </div>
      </div>
      <p className="text-sm text-ink-300">
        Urgent steps come first. SIMSwap SOS does not carry out any of these steps. {AI_NOTICE}
      </p>
      {update.error && <ErrorState error={update.error} title="Could not save that change" />}
      <ol className="flex flex-col gap-3">
        {actions.map((a) => (
          <RecoveryActionCard key={a.id} action={a} onChange={(body) => update.mutate({ actionId: a.id, body })} />
        ))}
      </ol>
    </div>
  );
}
