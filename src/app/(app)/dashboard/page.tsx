"use client";

import Link from "next/link";
import { ArrowRight, FilePlus2, ListChecks, CircleAlert, ClipboardList } from "lucide-react";
import { Card, SectionTitle } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { IncidentStatusBadge } from "@/components/IncidentStatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { TiltCard } from "@/components/TiltCard";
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
  const pct = item.actions_total ? Math.round((item.actions_completed / item.actions_total) * 100) : 0;

  return (
    <section aria-labelledby="focus" className="flex animate-rise flex-col gap-3 [animation-delay:80ms]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="focus" className="text-lg font-semibold text-text">
          Current case
        </h2>
        <span className="rounded-control border border-border bg-bg/70 px-2 py-0.5 font-mono text-xs text-text-muted">
          {caseId(item.id)}
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-3 [perspective:1200px]">
        <TiltCard max={5}>
          <Card as="section" aria-label="Current status" className="flex h-full flex-col gap-3">
            <h3 className="text-sm font-medium text-text-muted">Status</h3>
            <div>
              <IncidentStatusBadge status={item.status} />
            </div>
            <p className="text-sm text-text">{incidentTypeLabels[item.incident_type]}</p>
            <p className="text-sm text-text-muted">{confirmationLabels[item.confirmation_state]}</p>
            <div className="mt-auto pt-2">
              <div className="mb-1 flex justify-between text-xs text-text-muted">
                <span>Checklist progress</span>
                <span className="font-mono">{pct}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                aria-label="Checklist progress"
                className="h-1.5 overflow-hidden rounded-control bg-surface-2"
              >
                <div className="progress-fill h-full rounded-control transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <p className="text-xs text-text-subtle">{STATUS_NOTE}</p>
          </Card>
        </TiltCard>

        <TiltCard max={5} className="md:col-span-2">
          <Card as="section" aria-label="Next recommended action" className="relative flex h-full flex-col gap-3 overflow-hidden">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-56 rounded-full bg-accent/10 blur-3xl" />
            <h3 className="text-sm font-medium text-text-muted">Next recommended action</h3>
            {isLoading ? (
              <p className="text-sm text-text-muted">Loading…</p>
            ) : next ? (
              <>
                <p className="max-w-prose text-lg font-semibold tracking-tight text-text">{next.title}</p>
                <p className="max-w-prose text-sm leading-6 text-text-muted">{next.why_it_matters}</p>
                <Link href={`/incidents/${item.id}`} className={buttonClasses("primary", "mt-auto self-start")}>
                  Open checklist
                  <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
                </Link>
              </>
            ) : item.actions_total === 0 ? (
              <>
                <p className="text-lg font-semibold tracking-tight text-text">Generate your recovery checklist</p>
                <p className="max-w-prose text-sm leading-6 text-text-muted">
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
        </TiltCard>
      </div>

      <Card as="section" aria-label="Missing information" className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-text-muted">Still missing</h3>
        {isLoading ? (
          <p className="text-sm text-text-muted">Loading…</p>
        ) : gaps.length === 0 ? (
          <p className="text-sm text-text">Nothing obvious is missing from this record.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {gaps.slice(0, 4).map((g) => (
              <li key={g} className="flex gap-2 rounded-control border border-warning-border/70 bg-warning-soft/50 px-3 py-2 text-sm text-text">
                <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.75} />
                {g}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

function IncidentRow({ i }: { i: IncidentListItem }) {
  const pct = i.actions_total ? Math.round((i.actions_completed / i.actions_total) * 100) : 0;
  return (
    <li>
      <Link
        href={`/incidents/${i.id}`}
        className="surface-card lift group flex h-full flex-col gap-3 rounded-card p-4 hover:border-accent-border"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm text-text">{caseId(i.id)}</span>
          <IncidentStatusBadge status={i.status} />
        </div>
        <p className="text-sm text-text">{incidentTypeLabels[i.incident_type]}</p>
        <div className="mt-auto">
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
            <div className="progress-fill h-full rounded-control transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-xs text-text-subtle">Opened {formatDate(i.created_at)}</p>
          <ArrowRight
            aria-hidden
            className="size-4 text-text-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent-strong"
            strokeWidth={1.75}
          />
        </div>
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
      <div className="glass relative flex animate-rise flex-wrap items-center justify-between gap-4 overflow-hidden rounded-sheet p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Your workspace</p>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-text sm:text-2xl">Dashboard</h1>
          <p className="mt-1 text-sm text-text-muted">
            {data && data.length > 0
              ? `${data.length} incident record${data.length === 1 ? "" : "s"} in your account.`
              : "Start a record if you think your SIM may have been replaced."}
          </p>
        </div>
        <Link
          href="/incidents/new"
          className={buttonClasses(data && data.length ? "secondary" : "primary", "relative self-start sm:self-auto")}
        >
          <FilePlus2 aria-hidden className="size-4" strokeWidth={1.75} />
          New incident record
        </Link>
      </div>

      {isLoading && (
        <div role="status" aria-label="Loading incidents" className="grid gap-3 md:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="glass h-40 animate-pulse rounded-card" />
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
        <section aria-labelledby="all" className="animate-rise [animation-delay:160ms]">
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
