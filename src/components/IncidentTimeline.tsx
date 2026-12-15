"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/EmptyState";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { ConfidenceTag } from "@/components/ConfidenceTag";
import { useCreateEvent } from "@/lib/api/hooks";
import { errorText } from "@/lib/api/errors";
import { eventTypeLabels } from "@/lib/labels";
import { formatDateTime, fromLocalInput } from "@/lib/utils";
import { EVENT_TYPES, type Evidence, type EventType, type TimelineEvent } from "@/types/domain";

export function IncidentTimeline({
  incidentId,
  events,
  evidence,
}: {
  incidentId: string;
  events: TimelineEvent[];
  evidence: Evidence[];
}) {
  const create = useCreateEvent(incidentId);
  const [type, setType] = useState<EventType>("provider_contacted");
  const [desc, setDesc] = useState("");
  const [when, setWhen] = useState("");
  const [err, setErr] = useState<string | null>(null);

  // Chronological. Events with no date sort by when they were added.
  const sorted = [...events].sort((a, b) => (a.event_at ?? a.created_at).localeCompare(b.event_at ?? b.created_at));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (desc.trim().length < 3) return setErr("Describe what happened.");
    setErr(null);
    create.mutate(
      { event_type: type, description: desc.trim(), event_at: fromLocalInput(when) },
      {
        onSuccess: () => {
          setDesc("");
          setWhen("");
        },
        onError: (e2) => setErr(errorText(e2)),
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="tl">
        <SectionTitle>
          <span id="tl">Timeline</span>
        </SectionTitle>
        {sorted.length === 0 ? (
          <EmptyState title="No events yet">Add what happened and when. Rough times are fine.</EmptyState>
        ) : (
          <ol className="relative ml-1 flex flex-col gap-5 border-l-2 border-accent-border pl-6">
            {sorted.map((ev) => {
              const src = ev.source_evidence_id ? evidence.find((x) => x.id === ev.source_evidence_id) : null;
              return (
                <li key={ev.id} className="relative">
                  <span aria-hidden className="absolute -left-[31px] top-1.5 size-3 rounded-full border-2 border-accent bg-bg shadow-[0_0_0_3px_rgb(12_125_70/0.12)]" />
                  <p className="font-mono text-xs text-text-muted">
                    {ev.event_at ? formatDateTime(ev.event_at) : `Time not given (added ${formatDateTime(ev.created_at)})`}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-text">{eventTypeLabels[ev.event_type]}</p>
                  <p className="text-sm text-text">{ev.description}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <ProvenanceTag provenance={ev.provenance} />
                    {ev.confidence && <ConfidenceTag confidence={ev.confidence} />}
                    {src && <span className="text-xs text-text-muted">From: {src.file_name ?? "note"}</span>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <Card as="section" aria-label="Add an event">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <SectionTitle as="h3" className="mb-0">
            Add an event
          </SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              {(p) => (
                <Select value={type} onChange={(e) => setType(e.target.value as EventType)} {...p}>
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {eventTypeLabels[t]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="When" optional>
              {(p) => <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} {...p} />}
            </Field>
          </div>
          <Field label="What happened" error={err ?? undefined}>
            {(p) => <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} {...p} />}
          </Field>
          <Button type="submit" loading={create.isPending} className="self-start">
            <Plus aria-hidden className="size-4" strokeWidth={1.75} />
            Add to timeline
          </Button>
        </form>
      </Card>
    </div>
  );
}
