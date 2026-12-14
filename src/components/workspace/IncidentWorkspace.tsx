"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Tabs, tabPanelProps } from "@/components/ui/tabs";
import { ErrorState } from "@/components/ErrorState";
import { IncidentStatusBadge } from "@/components/IncidentStatusBadge";
import { EvidenceUploader } from "@/components/EvidenceUploader";
import { IncidentTimeline } from "@/components/IncidentTimeline";
import { IdentityDependencyMap } from "@/components/IdentityDependencyMap";
import { ComplaintEditor } from "@/components/ComplaintEditor";
import { OverviewTab } from "./OverviewTab";
import { PlanTab } from "./PlanTab";
import { useIncident } from "@/lib/api/hooks";
import { ApiClientError } from "@/lib/api/errors";
import { confirmationLabels, incidentTypeLabels } from "@/lib/labels";
import { STATUS_NOTE } from "@/lib/copy";
import { caseId, formatDate } from "@/lib/utils";

export function IncidentWorkspace({ incidentId }: { incidentId: string }) {
  const { data, isLoading, error, refetch, isRefetching } = useIncident(incidentId);
  const [tab, setTab] = useState("overview");

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading case file" className="flex flex-col gap-4">
        <div className="h-32 rounded-card border border-ink-700 bg-ink-850" />
        <div className="h-64 rounded-card border border-ink-700 bg-ink-850" />
      </div>
    );
  }
  if (error || !data) {
    const notFound = error instanceof ApiClientError && error.code === "not_found";
    return (
      <div className="flex flex-col gap-4">
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1 text-sm text-signal-400">
          <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
          Dashboard
        </Link>
        <ErrorState
          error={error}
          title={notFound ? "Case not found" : "Could not load this case"}
          onRetry={notFound ? undefined : () => refetch()}
          retrying={isRefetching}
        />
      </div>
    );
  }

  const { incident } = data;
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "timeline", label: "Timeline", count: data.timeline.length },
    { id: "evidence", label: "Evidence", count: data.evidence.length },
    { id: "identity", label: "Identity map", count: data.dependencies.length },
    { id: "plan", label: "Recovery plan", count: data.actions.filter((a) => a.status !== "completed").length },
    { id: "complaints", label: "Complaints", count: data.complaints.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-signal-400">
        <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
        Dashboard
      </Link>

      <header className="rounded-card border border-ink-700 bg-ink-850 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-ink-400">CASE FILE</p>
            <h1 className="font-mono text-xl font-medium text-ink-50">{caseId(incident.id)}</h1>
          </div>
          <IncidentStatusBadge status={incident.status} />
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-ink-400">Type (your choice)</dt>
            <dd className="text-ink-100">{incidentTypeLabels[incident.incident_type]}</dd>
          </div>
          <div>
            <dt className="text-ink-400">Confirmation</dt>
            <dd className="text-ink-100">{confirmationLabels[incident.confirmation_state]}</dd>
          </div>
          <div>
            <dt className="text-ink-400">Opened</dt>
            <dd className="font-mono text-ink-100">{formatDate(incident.created_at)}</dd>
          </div>
        </dl>
        <p className="mt-4 border-t border-ink-700 pt-3 text-sm text-ink-300">{STATUS_NOTE}</p>
      </header>

      <Tabs tabs={tabs} value={tab} onChange={setTab} label="Case sections" />

      <div {...tabPanelProps(tab)} className="outline-offset-4">
        {tab === "overview" && <OverviewTab detail={data} />}
        {tab === "timeline" && <IncidentTimeline incidentId={incident.id} events={data.timeline} evidence={data.evidence} />}
        {tab === "evidence" && <EvidenceUploader incidentId={incident.id} evidence={data.evidence} />}
        {tab === "identity" && <IdentityDependencyMap incidentId={incident.id} items={data.dependencies} />}
        {tab === "plan" && <PlanTab detail={data} />}
        {tab === "complaints" && <ComplaintEditor incidentId={incident.id} drafts={data.complaints} />}
      </div>
    </div>
  );
}
