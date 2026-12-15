"use client";

import Link from "next/link";
import { ArrowRight, FilePlus2, ListChecks, CircleAlert, ClipboardList } from "lucide-react";
import { Card, SectionTitle } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { IncidentStatusBadge } from "@/components/IncidentStatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { useIncident, useIncidents } from "@/lib/api/hooks";
import { computeGaps, nextAction } from "@/lib/plan";
import { confirmationLabels, incidentTypeLabels } from "@/lib/labels";
import { caseId, formatDate } from "@/lib/utils";
import { STATUS_NOTE } from "@/lib/copy";
import type { IncidentListItem } from "@/types/api";

function FocusCase({ item }: { item: IncidentListItem }) {
  const { data: detail, isLoading } = useIncident(item.id);
  const next = detail ? nextAction(detail.actions) : null;
  const gaps = detail ? computeGaps(detail) : [];

  return (
    <section aria-labelledby="focus" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="focus" className="text-lg font-semibold text-text">
          Current case
        </h2>
        <span className="font-mono text-sm text-text-muted">{caseId(item.id)}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Card as="section" aria-label="Current status" className="flex flex-col gap-3">
          <h3 className="text-sm font-medium text-text-muted">Status</h3>
          <div>
            <IncidentStatusBadge status={item.status} />
          </div>
          <p className="text-sm text-text">{incidentTypeLabels[item.incident_type]}</p>
          <p className="text-sm text-text-muted">{confirmationLabels[item.confirmation_state]}</p>
          <p className="text-xs text-text-subtle">{STATUS_NOTE}</p>
        </Card>

        <Card as="section" aria-label="Next recommended action" className="flex flex-col gap-3">
          <h3 className="text-sm font-medium text-text-muted">Next recommended action</h3>
          {isLoading ? (
            <p className="text-sm text-text-muted">Loading…</p>
          ) : next ? (
            <>
              <p className="text-base font-medium text-text">{next.title}</p>
              <p className="text-sm text-text-muted">{next.why_it_matters}</p>
              <Link href={`/incidents/${item.id}`} className={buttonClasses("primary", "mt-auto self-start")}>
                Open checklist
                <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
              </Link>
            </>
          ) : item.actions_total === 0 ? (
            <>
              <p className="text-base font-medium text-text">Generate your recovery checklist</p>
              <p className="text-sm text-text-muted">
                A short, prioritized list. Each step shows its source or says it has none.
              </p>
              <Link href={`/incidents/${item.id}`} className={buttonClasses("primary", "mt-auto self-start")}>
                Open case file
                <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
              </Link>
            </>
          ) : (
            <p className="text-sm text-text">Every checklist step is marked completed. You can review or close the case.</p>
          )}
        </Card>

        <Card as="section" aria-label="Missing information" className="flex flex-col gap-3">
          <h3 className="text-sm font-medium text-text-muted">Still missing</h3>
          {isLoading ? (
            <p className="text-sm text-text-muted">Loading…</p>
          ) : gaps.length === 0 ? (
            <p className="text-sm text-text">Nothing obvious is missing from this record.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {gaps.slice(0, 4).map((g) => (
                <li key={g} className="flex gap-2 text-sm text-text">
                  <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.75} />
                  {g}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}

function IncidentRow({ i }: { i: IncidentListItem }) {
  const pct = i.actions_total ? Math.round((i.actions_completed / i.actions_total) * 100) : 0;
  return (
    <li>
      <Link
        href={`/incidents/${i.id}`}
        className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 transition-colors duration-150 ease-out hover:border-control-border"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm text-text">{caseId(i.id)}</span>
          <IncidentStatusBadge status={i.status} />
        </div>
        <p className="text-sm text-text">{incidentTypeLabels[i.incident_type]}</p>
        <div>
          <div className="mb-1 flex justify-between text-xs text-text-muted">
            <span>{i.actions_total ? "Checklist progress" : "No checklist yet"}</span>
            {i.actions_total > 0 && (
              <span className="font-mono">
                {i.actions_completed} of {i.actions_total} done
              </span>
            )}
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Checklist progress"
            className="h-1.5 overflow-hidden rounded-control bg-surface-2"
          >
            <div className="h-full bg-accent transition-[width] duration-200 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <p className="font-mono text-xs text-text-subtle">Opened {formatDate(i.created_at)}</p>
      </Link>
    </li>
  );
}

export default function DashboardPage() {
  const { data, isLoading, error, refetch, isRefetching } = useIncidents();
  const open = data?.filter((i) => i.status !== "closed" && i.status !== "resolved") ?? [];
  const focus = open[0] ?? data?.[0];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-text">Dashboard</h1>
        <Link href="/incidents/new" className={buttonClasses(data && data.length ? "secondary" : "primary")}>
          <FilePlus2 aria-hidden className="size-4" strokeWidth={1.75} />
          New incident record
        </Link>
      </div>

      {isLoading && (
        <div role="status" aria-label="Loading incidents" className="grid gap-3 md:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-40 rounded-card border border-border bg-surface" />
          ))}
        </div>
      )}

      {error && <ErrorState error={error} title="Could not load your incidents" onRetry={() => refetch()} retrying={isRefetching} />}

      {data && data.length === 0 && (
        <EmptyState
          icon={<ClipboardList aria-hidden className="size-6" strokeWidth={1.75} />}
          title="No incident records yet"
          action={
            <Link href="/incidents/new" className={buttonClasses("primary")}>
              Start an incident record
            </Link>
          }
        >
          If you think your SIM may have been replaced without your approval, start a record. It takes a few minutes.
        </EmptyState>
      )}

      {focus && <FocusCase item={focus} />}

      {data && data.length > 0 && (
        <section aria-labelledby="all">
          <SectionTitle>
            <span id="all">All incidents</span>
          </SectionTitle>
          <ul className="grid gap-3 md:grid-cols-2">
            {data.map((i) => (
              <IncidentRow key={i.id} i={i} />
            ))}
          </ul>
        </section>
      )}

      <p className="flex items-start gap-2 text-xs text-text-subtle">
        <ListChecks aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        SIMSwap SOS does not contact your provider or secure accounts for you.
      </p>
    </div>
  );
}
