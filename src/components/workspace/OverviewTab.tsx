"use client";

import { useState } from "react";
import { Bot, Check, Pencil, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { ErrorState } from "@/components/ErrorState";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { ConfidenceTag } from "@/components/ConfidenceTag";
import { useAnalyze, useReviewFact, useUpdateIncident } from "@/lib/api/hooks";
import { canTransition } from "@/lib/incidents/status";
import { factFieldLabel, statusLabels } from "@/lib/labels";
import { AI_NOTICE } from "@/lib/copy";
import { formatDateTime } from "@/lib/utils";
import { INCIDENT_STATUSES, type ExtractedFact, type IncidentDetail, type IncidentStatus } from "@/types/domain";

function SummaryList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div>
      <h4 className="text-sm font-medium text-text">{title}</h4>
      {items.length ? (
        <ul className="mt-1 list-disc pl-5 text-sm text-text">
          {items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-text-subtle">{empty}</p>
      )}
    </div>
  );
}

function FactRow({ fact, incidentId, evidenceName }: { fact: ExtractedFact; incidentId: string; evidenceName: string | null }) {
  const review = useReviewFact(incidentId);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(fact.corrected_value ?? fact.value);
  const shown = fact.review_state === "corrected" ? (fact.corrected_value ?? fact.value) : fact.value;
  const stateText = {
    pending: "Needs your check",
    accepted: "Accepted by you",
    corrected: "Changed by you",
    rejected: "Rejected by you",
  }[fact.review_state];

  return (
    <li className="surface-card lift rounded-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-medium text-text-muted">{factFieldLabel(fact.field)}</h4>
        {fact.review_state === "corrected" ? (
          <ProvenanceTag provenance="reported" label="Changed by you" icon={Pencil} />
        ) : (
          <ProvenanceTag provenance="extracted" />
        )}
        <ConfidenceTag confidence={fact.confidence} />
      </div>
      <p className={`mt-1 break-words text-base ${fact.review_state === "rejected" ? "text-text-subtle line-through" : "text-text"}`}>
        {shown}
      </p>
      {fact.review_state === "corrected" && <p className="text-xs text-text-subtle">AI originally read: {fact.value}</p>}
      <p className="mt-1 text-xs text-text-muted">
        {evidenceName ? `From evidence: ${evidenceName}` : "No evidence linked"} · {stateText}
      </p>

      {editing ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <Field label="Your change" className="flex-1">
            {(p) => <Input value={value} onChange={(e) => setValue(e.target.value)} {...p} />}
          </Field>
          <Button
            variant="primary"
            loading={review.isPending}
            onClick={() =>
              review.mutate(
                { factId: fact.id, body: { review_state: "corrected", corrected_value: value } },
                { onSuccess: () => setEditing(false) },
              )
            }
          >
            Save change
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            disabled={review.isPending || fact.review_state === "accepted"}
            onClick={() => review.mutate({ factId: fact.id, body: { review_state: "accepted" } })}
            aria-label={`Accept ${factFieldLabel(fact.field)}`}
          >
            <Check aria-hidden className="size-4" strokeWidth={1.75} />
            Accept
          </Button>
          <Button onClick={() => setEditing(true)} aria-label={`Change ${factFieldLabel(fact.field)}`}>
            <Pencil aria-hidden className="size-4" strokeWidth={1.75} />
            Change
          </Button>
          <Button
            disabled={review.isPending || fact.review_state === "rejected"}
            onClick={() => review.mutate({ factId: fact.id, body: { review_state: "rejected" } })}
            aria-label={`Reject ${factFieldLabel(fact.field)}`}
          >
            <X aria-hidden className="size-4" strokeWidth={1.75} />
            Reject
          </Button>
        </div>
      )}
      {review.error && <ErrorState className="mt-3" error={review.error} title="Could not save your review" />}
    </li>
  );
}

/** A run left "analyzing" for over 5 minutes is stale; the server allows a retry then too. */
function isStaleRun(updatedAt: string): boolean {
  return Date.now() - Date.parse(updatedAt) > 5 * 60_000;
}

export function OverviewTab({ detail }: { detail: IncidentDetail }) {
  const { incident, facts, evidence } = detail;
  const analyze = useAnalyze(incident.id);
  const updateIncident = useUpdateIncident(incident.id);
  const staleRun = isStaleRun(incident.updated_at);
  const processing = analyze.isPending || (incident.status === "analyzing" && !staleRun);
  const failed = analyze.isError || incident.status === "failed_analysis";
  const s = incident.summary;
  const nextStatuses = INCIDENT_STATUSES.filter((x) => x !== incident.status && canTransition(incident.status, x) && x !== "analyzing" && x !== "failed_analysis" && x !== "submitted" && x !== "draft");

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="sum">
        <SectionTitle
          action={
            <Button variant={s ? "secondary" : "primary"} onClick={() => analyze.mutate()} loading={processing} disabled={processing}>
              {!processing && <Bot aria-hidden className="size-4" strokeWidth={1.75} />}
              {processing ? "Generating with AI…" : s ? "Generate again" : "Generate summary with AI"}
            </Button>
          }
        >
          <span id="sum">Summary</span>
        </SectionTitle>

        {failed && !processing && (
          <ErrorState
            className="mb-3"
            title="AI summary did not finish"
            error={analyze.error ?? new Error("The last AI run did not complete. Your record is unchanged.")}
            onRetry={() => analyze.mutate()}
          />
        )}

        {s ? (
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <ProvenanceTag provenance="ai_suggestion" />
              <span className="font-mono text-xs text-text-subtle">
                {s.model ?? "model unknown"} · {formatDateTime(s.generated_at)}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <SummaryList title="What you reported" items={s.reported} empty="Nothing recorded." />
              <SummaryList title="Evidence available" items={s.evidence_available} empty="No evidence added yet." />
              <SummaryList title="Still uncertain" items={s.uncertain} empty="Nothing flagged." />
              <SummaryList title="Done so far" items={s.done} empty="Nothing completed yet." />
              <SummaryList title="Missing" items={s.missing} empty="Nothing obvious is missing." />
            </div>
            {s.warnings.length > 0 && (
              <ul className="flex flex-col gap-1 rounded-control border border-warning-border bg-warning-soft p-3 text-sm text-warning">
                {s.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            <Alert variant="info" role="note">
              <Bot aria-hidden />
              <AlertTitle>Generated by AI · check before you rely on it</AlertTitle>
              <AlertDescription>{AI_NOTICE}</AlertDescription>
            </Alert>
          </Card>
        ) : (
          !failed && (
            <Card>
              <p className="text-sm text-text">
                No summary yet. Generate a summary with AI from your notes and evidence. It will list details for you to
                check and show what is reported, uncertain or missing. AI can be wrong, and this does not confirm a SIM
                replacement.
              </p>
            </Card>
          )
        )}
      </section>

      <section aria-labelledby="facts">
        <SectionTitle>
          <span id="facts">Facts AI read from your files ({facts.length})</span>
        </SectionTitle>
        {facts.length === 0 ? (
          <p className="text-sm text-text-muted">
            No AI-read facts yet. Add evidence and generate a summary. Details such as dates and reference numbers will
            appear here for you to accept, change or reject.
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-text-muted">
              AI read these from your evidence. They may be wrong. Nothing is used until you accept, change or reject it.
            </p>
            <ul className="flex flex-col gap-3">
              {facts.map((f) => (
                <FactRow
                  key={f.id}
                  fact={f}
                  incidentId={incident.id}
                  evidenceName={
                    f.source_evidence_id
                      ? (() => {
                          const e = evidence.find((x) => x.id === f.source_evidence_id);
                          return e ? (e.file_name ?? "Note") : null;
                        })()
                      : null
                  }
                />
              ))}
            </ul>
          </>
        )}
      </section>

      {nextStatuses.length > 0 && (
        <section aria-labelledby="st">
          <SectionTitle>
            <span id="st">Case status</span>
          </SectionTitle>
          <Card className="flex flex-col gap-3">
            <p className="text-sm text-text-muted">
              You decide the status of your own case. For example, mark it as waiting once you have contacted your provider.
            </p>
            <Field label="Change status to" className="sm:w-72">
              {(p) => (
                <Select
                  value=""
                  disabled={updateIncident.isPending}
                  onChange={(e) => e.target.value && updateIncident.mutate({ status: e.target.value as IncidentStatus })}
                  {...p}
                >
                  <option value="">Choose…</option>
                  {nextStatuses.map((x) => (
                    <option key={x} value={x}>
                      {statusLabels[x]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {updateIncident.error && <ErrorState error={updateIncident.error} title="Could not change status" />}
          </Card>
        </section>
      )}
    </div>
  );
}
