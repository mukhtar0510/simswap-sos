"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCheck, Copy, Download, FilePenLine, Save, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { ErrorState } from "@/components/ErrorState";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { SourceCitation } from "@/components/SourceCitation";
import { useCreateComplaint, useUpdateComplaint } from "@/lib/api/hooks";
import { errorText } from "@/lib/api/errors";
import { recipientLabels, reviewStatusLabels } from "@/lib/labels";
import { AI_NOTICE, COMPLAINT_NOTE } from "@/lib/copy";
import { formatDateTime } from "@/lib/utils";
import { RECIPIENT_TYPES, type ComplaintDraft, type RecipientType } from "@/types/domain";

const MISSING_RE = /\[MISSING:[^\]]*\]/g;

function Editor({ incidentId, draft }: { incidentId: string; draft: ComplaintDraft }) {
  const update = useUpdateComplaint(incidentId);
  const [subject, setSubject] = useState(draft.subject);
  const [content, setContent] = useState(draft.draft_content);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = subject !== draft.subject || content !== draft.draft_content;
  const missing = useMemo(() => Array.from(new Set(content.match(MISSING_RE) ?? [])), [content]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  function save(extra?: { review_status: "reviewed" | "copied" | "draft" }, done?: string) {
    update.mutate(
      { complaintId: draft.id, body: { subject, draft_content: content, ...extra } },
      { onSuccess: () => done && setMsg(done) },
    );
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${content}`);
      setMsg("Copied to clipboard.");
      update.mutate({
        complaintId: draft.id,
        body: { subject, draft_content: content, review_status: draft.review_status === "reviewed" ? "reviewed" : "copied" },
      });
    } catch {
      setMsg("Could not copy. Select the text and copy it yourself.");
    }
  }

  function download() {
    const blob = new Blob([`${subject}\n\n${content}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `complaint-draft-${recipientLabels[draft.recipient_type].toLowerCase().replace(/\s+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <p role="note" className="rounded-control border border-signal-500/50 bg-signal-950 p-3 text-sm text-ink-100">
        {COMPLAINT_NOTE} SIMSwap SOS does not send it for you.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <ProvenanceTag provenance="ai_suggestion" />
        <span className="text-xs text-ink-300">
          {reviewStatusLabels[draft.review_status]} · updated <span className="font-mono">{formatDateTime(draft.updated_at)}</span>
        </span>
      </div>

      {missing.length > 0 ? (
        <div role="status" className="rounded-control border border-warning-400/50 bg-warning-950 p-3">
          <p className="flex items-center gap-2 text-sm font-medium text-warning-400">
            <TriangleAlert aria-hidden className="size-4" strokeWidth={1.75} />
            {missing.length} detail{missing.length === 1 ? "" : "s"} still to fill in
          </p>
          <ul className="mt-2 list-disc pl-5 font-mono text-xs text-ink-100">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-300">Replace each [MISSING: …] in the text below with the real detail, or delete the line.</p>
        </div>
      ) : (
        <p className="text-sm text-success-400">No [MISSING: …] placeholders left in this draft.</p>
      )}

      <Field label="Subject">{(p) => <Input value={subject} onChange={(e) => setSubject(e.target.value)} {...p} />}</Field>
      <Field label="Draft (you can edit everything)">
        {(p) => <Textarea rows={18} className="font-mono text-sm leading-6" value={content} onChange={(e) => setContent(e.target.value)} {...p} />}
      </Field>

      {draft.sources.length > 0 && (
        <section aria-label="Sources used">
          <h4 className="mb-2 text-sm font-medium text-ink-100">Sources to check before you send</h4>
          <div className="flex flex-col gap-2">
            {draft.sources.map((s) => (
              <SourceCitation key={s.source_id} citation={s} compact />
            ))}
          </div>
        </section>
      )}
      <p className="text-xs text-ink-300">{AI_NOTICE}</p>

      {update.error && <ErrorState error={update.error} title="Could not save the draft" />}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => save(undefined, "Saved.")} disabled={!dirty} loading={update.isPending}>
          <Save aria-hidden className="size-4" strokeWidth={1.75} />
          Save changes
        </Button>
        <Button onClick={copy}>
          <Copy aria-hidden className="size-4" strokeWidth={1.75} />
          Copy
        </Button>
        <Button onClick={download}>
          <Download aria-hidden className="size-4" strokeWidth={1.75} />
          Download .txt
        </Button>
        <Button
          variant={draft.review_status === "reviewed" && !dirty ? "ghost" : "primary"}
          onClick={() => save({ review_status: "reviewed" }, "Marked as reviewed.")}
          disabled={draft.review_status === "reviewed" && !dirty}
        >
          <CheckCheck aria-hidden className="size-4" strokeWidth={1.75} />
          Mark as reviewed
        </Button>
        <span role="status" className="text-sm text-ink-300">
          {msg}
        </span>
      </div>
    </div>
  );
}

export function ComplaintEditor({ incidentId, drafts }: { incidentId: string; drafts: ComplaintDraft[] }) {
  const create = useCreateComplaint(incidentId);
  const [recipient, setRecipient] = useState<RecipientType>("mobile_provider");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = drafts.find((d) => d.id === selectedId) ??
    [...drafts].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ??
    null;

  return (
    <div className="flex flex-col gap-6">
      <Card as="section" aria-label="Generate a draft" className="flex flex-col gap-4">
        <SectionTitle as="h3" className="mb-0">
          Prepare a complaint draft
        </SectionTitle>
        <p className="text-sm text-ink-200">
          Pick who the complaint is for. We write a first draft from your record, mark what is missing, and you edit it
          and submit it yourself. Do not put passwords, PINs or one-time codes in it.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Recipient" className="sm:w-64">
            {(p) => (
              <Select value={recipient} onChange={(e) => setRecipient(e.target.value as RecipientType)} {...p}>
                {RECIPIENT_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {recipientLabels[r]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button
            variant={drafts.length === 0 ? "primary" : "secondary"}
            loading={create.isPending}
            onClick={() => create.mutate({ recipient_type: recipient }, { onSuccess: (d) => setSelectedId(d.id) })}
          >
            <FilePenLine aria-hidden className="size-4" strokeWidth={1.75} />
            {create.isPending ? "Drafting…" : "Generate draft"}
          </Button>
        </div>
        {create.error && <p role="alert" className="text-sm text-danger-500">{errorText(create.error)}</p>}
      </Card>

      {drafts.length > 1 && (
        <Field label="Your drafts" className="sm:w-80">
          {(p) => (
            <Select value={selected?.id ?? ""} onChange={(e) => setSelectedId(e.target.value)} {...p}>
              {drafts.map((d) => (
                <option key={d.id} value={d.id}>
                  {recipientLabels[d.recipient_type]} · {formatDateTime(d.created_at)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}

      {selected && <Editor key={selected.id} incidentId={incidentId} draft={selected} />}
    </div>
  );
}
