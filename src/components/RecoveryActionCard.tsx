"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/input";
import { SourceCitation } from "@/components/SourceCitation";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { actionStatusLabels, priorityLabels } from "@/lib/labels";
import { NO_SOURCE_LABEL } from "@/lib/copy";
import { cn } from "@/lib/utils";
import { ACTION_STATUSES, type ActionStatus, type RecoveryAction } from "@/types/domain";

const priorityCls: Record<RecoveryAction["priority"], string> = {
  urgent: "border-danger-border bg-danger-soft text-danger",
  high: "border-warning-border bg-warning-soft text-warning",
  normal: "border-border-strong text-text",
  low: "border-border-strong text-text-muted",
};

export function RecoveryActionCard({
  action,
  onChange,
  pending,
}: {
  action: RecoveryAction;
  onChange: (body: { status?: ActionStatus; notes?: string | null }) => void;
  pending?: boolean;
}) {
  const [notes, setNotes] = useState(action.notes ?? "");
  const done = action.status === "completed";
  const dirty = notes !== (action.notes ?? "");

  return (
    <li
      className={cn(
        "surface-card lift rounded-card p-4 sm:p-5",
        done ? "border-success-border" : action.priority === "urgent" ? "border-danger-border" : "border-border",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-control border px-2 py-0.5 text-xs font-medium",
            priorityCls[action.priority],
          )}
        >
          {action.priority === "urgent" && <CircleAlert aria-hidden className="size-3.5" strokeWidth={1.75} />}
          {priorityLabels[action.priority]}
        </span>
        {done && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <CircleCheck aria-hidden className="size-3.5" strokeWidth={1.75} />
            Completed
          </span>
        )}
        {!action.source && <ProvenanceTag provenance="ai_suggestion" />}
        {dirty && <ProvenanceTag provenance="reported" label="Changed by you" icon={Pencil} />}
      </div>

      <h3 className={cn("mt-2 text-base font-semibold", done ? "text-text-muted" : "text-text")}>{action.title}</h3>
      <p className="mt-1 text-sm text-text">
        <span className="font-medium text-text">Why it matters: </span>
        {action.why_it_matters}
      </p>

      {action.prepare.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-medium text-text">Have ready</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-text">
            {action.prepare.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3">
        {action.source ? (
          <SourceCitation citation={action.source} compact />
        ) : (
          <p className="text-xs text-text-muted">{NO_SOURCE_LABEL}</p>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[14rem_1fr]">
        <Field label="Status">
          {(p) => (
            <Select
              value={action.status}
              disabled={pending}
              onChange={(e) => onChange({ status: e.target.value as ActionStatus })}
              {...p}
            >
              {ACTION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {actionStatusLabels[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="flex flex-col gap-2">
          <Field label="Your notes" optional hint="No passwords, PINs or codes.">
            {(p) => <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} {...p} />}
          </Field>
          {dirty && (
            <Button className="self-start" onClick={() => onChange({ notes: notes.trim() || null })}>
              Save notes
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
