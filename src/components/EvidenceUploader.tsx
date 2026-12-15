"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, ImageIcon, Paperclip, RotateCw, StickyNote, Trash2, TriangleAlert, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/EmptyState";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { ConfidenceTag } from "@/components/ConfidenceTag";
import { uploadEvidence } from "@/lib/api/client";
import { errorText } from "@/lib/api/errors";
import { qk, useDeleteEvidence } from "@/lib/api/hooks";
import { extractionStatusLabels } from "@/lib/labels";
import { UPLOAD_WARNING } from "@/lib/copy";
import { formatBytes, formatDateTime, fromLocalInput } from "@/lib/utils";
import type { Evidence } from "@/types/domain";

export const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"] as const;
export const MAX_BYTES = 4 * 1024 * 1024;

interface QueueItem {
  key: string;
  file: File;
  description: string;
  eventAt: string;
  status: "uploading" | "error";
  progress: number;
  error?: string;
}

function checkFile(f: File): string | null {
  if (!(ALLOWED_TYPES as readonly string[]).includes(f.type))
    return "This file type is not allowed. Use PNG, JPEG, WebP, PDF or plain text.";
  if (f.size > MAX_BYTES) return "File is too large (maximum 4 MB).";
  if (f.size === 0) return "This file is empty.";
  return null;
}

export function EvidenceUploader({ incidentId, evidence }: { incidentId: string; evidence: Evidence[] }) {
  const qc = useQueryClient();
  const del = useDeleteEvidence(incidentId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [description, setDescription] = useState("");
  const [eventAt, setEventAt] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteBusy, setNoteBusy] = useState(false);
  const [toDelete, setToDelete] = useState<Evidence | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.incident(incidentId) });
    qc.invalidateQueries({ queryKey: qk.incidents });
  };

  async function send(item: QueueItem) {
    const form = new FormData();
    form.set("file", item.file);
    form.set("description", item.description || item.file.name);
    const iso = fromLocalInput(item.eventAt);
    if (iso) form.set("event_at", iso);
    setQueue((q) => q.map((x) => (x.key === item.key ? { ...x, status: "uploading", progress: 0, error: undefined } : x)));
    try {
      await uploadEvidence(incidentId, form, (pct) =>
        setQueue((q) => q.map((x) => (x.key === item.key ? { ...x, progress: pct } : x))),
      );
      setQueue((q) => q.filter((x) => x.key !== item.key));
      refresh();
    } catch (e) {
      setQueue((q) => q.map((x) => (x.key === item.key ? { ...x, status: "error", error: errorText(e) } : x)));
    }
  }

  function onPick(files: FileList | null) {
    setFileError(null);
    if (!files) return;
    for (const file of Array.from(files)) {
      const problem = checkFile(file);
      if (problem) {
        setFileError(`${file.name}: ${problem}`);
        continue;
      }
      const item: QueueItem = {
        key: crypto.randomUUID(),
        file,
        description: description.trim(),
        eventAt,
        status: "uploading",
        progress: 0,
      };
      setQueue((q) => [...q, item]);
      void send(item);
    }
    setDescription("");
    setEventAt("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function addNote() {
    setNoteError(null);
    if (note.trim().length < 3) return setNoteError("Write a short note first.");
    setNoteBusy(true);
    try {
      const form = new FormData();
      form.set("description", note.trim());
      await uploadEvidence(incidentId, form);
      setNote("");
      refresh();
    } catch (e) {
      setNoteError(errorText(e));
    } finally {
      setNoteBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <SectionTitle as="h3" className="mb-0">
          Add a file
        </SectionTitle>
        <p role="note" className="flex gap-2 rounded-control border border-warning-border bg-warning-soft p-3 text-sm text-warning">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          {UPLOAD_WARNING}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What is this?" optional hint="For example: text from my provider.">
            {(p) => <Input value={description} onChange={(e) => setDescription(e.target.value)} {...p} />}
          </Field>
          <Field label="Date it relates to" optional>
            {(p) => <Input type="datetime-local" value={eventAt} onChange={(e) => setEventAt(e.target.value)} {...p} />}
          </Field>
        </div>
        <div>
          <input
            ref={inputRef}
            id="evidence-file"
            type="file"
            multiple
            accept={ALLOWED_TYPES.join(",")}
            className="sr-only"
            onChange={(e) => onPick(e.target.files)}
          />
          <label
            htmlFor="evidence-file"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-border-strong bg-surface-2 px-4 text-sm font-medium text-text transition-colors duration-150 ease-out hover:bg-surface-2 has-[:focus-visible]:outline-2"
          >
            <Upload aria-hidden className="size-4" strokeWidth={1.75} />
            Choose files
          </label>
          <p className="mt-2 text-xs text-text-muted">PNG, JPEG, WebP, PDF or plain text. Up to 4 MB each.</p>
        </div>
        {fileError && (
          <p role="alert" className="text-sm text-danger">
            {fileError}
          </p>
        )}
        {queue.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Uploads in progress">
            {queue.map((it) => (
              <li key={it.key} className="rounded-control border border-border bg-bg p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm text-text">{it.file.name}</span>
                  <span className="font-mono text-xs text-text-muted">{formatBytes(it.file.size)}</span>
                </div>
                {it.status === "uploading" ? (
                  <div
                    role="progressbar"
                    aria-label={`Uploading ${it.file.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={it.progress}
                    className="mt-2 h-1.5 overflow-hidden rounded-control bg-surface-2"
                  >
                    <div className="h-full bg-accent transition-[width] duration-150 ease-out" style={{ width: `${it.progress}%` }} />
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <p role="alert" className="text-sm text-danger">
                      {it.error}
                    </p>
                    <Button onClick={() => void send(it)}>
                      <RotateCw aria-hidden className="size-4" strokeWidth={1.75} />
                      Retry
                    </Button>
                    <Button variant="ghost" onClick={() => setQueue((q) => q.filter((x) => x.key !== it.key))}>
                      <X aria-hidden className="size-4" strokeWidth={1.75} />
                      Remove
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle as="h3" className="mb-0">
          Or write a note
        </SectionTitle>
        <Field label="Note" hint="Things you remember, or text you copied from a message. No passwords, PINs or codes." error={noteError ?? undefined}>
          {(p) => <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} {...p} />}
        </Field>
        <Button onClick={addNote} loading={noteBusy} className="self-start">
          <StickyNote aria-hidden className="size-4" strokeWidth={1.75} />
          Save note
        </Button>
      </Card>

      <section aria-labelledby="vault">
        <SectionTitle>
          <span id="vault">Evidence in this case ({evidence.length})</span>
        </SectionTitle>
        {evidence.length === 0 ? (
          <EmptyState icon={<Paperclip aria-hidden className="size-6" strokeWidth={1.75} />} title="No evidence yet">
            Screenshots of provider messages, emails about a SIM change, or a short note about what you saw all help.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {evidence.map((e) => (
              <li key={e.id} className="rounded-card border border-border bg-surface p-4">
                <div className="flex items-start gap-3">
                  {e.file_name ? (
                    e.mime_type?.startsWith("image/") ? (
                      <ImageIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-text-muted" strokeWidth={1.75} />
                    ) : (
                      <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-text-muted" strokeWidth={1.75} />
                    )
                  ) : (
                    <StickyNote aria-hidden className="mt-0.5 size-5 shrink-0 text-text-muted" strokeWidth={1.75} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium text-text">{e.file_name ?? "Note"}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-text">{e.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <ProvenanceTag provenance={e.provenance} />
                      <span className="text-xs text-text-muted">{extractionStatusLabels[e.extraction_status]}</span>
                      {e.extraction_confidence && <ConfidenceTag confidence={e.extraction_confidence} />}
                      {e.size_bytes !== null && <span className="font-mono text-xs text-text-subtle">{formatBytes(e.size_bytes)}</span>}
                      <span className="font-mono text-xs text-text-subtle">
                        {e.event_at ? `Dated ${formatDateTime(e.event_at)}` : `Added ${formatDateTime(e.created_at)}`}
                      </span>
                    </div>
                  </div>
                  <Button variant="ghost" onClick={() => setToDelete(e)} aria-label={`Remove ${e.file_name ?? "note"}`}>
                    <Trash2 aria-hidden className="size-4" strokeWidth={1.75} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Remove this evidence?"
        footer={
          <>
            <Button onClick={() => setToDelete(null)}>Keep it</Button>
            <Button
              variant="danger"
              loading={del.isPending}
              onClick={() => toDelete && del.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
            >
              Remove evidence
            </Button>
          </>
        }
      >
        <p>
          This removes {toDelete?.file_name ?? "the note"} and any details extracted from it. Use this if you added
          something sensitive by mistake.
        </p>
        {del.error && (
          <p role="alert" className="mt-2 text-danger">
            {errorText(del.error)}
          </p>
        )}
      </Dialog>
    </div>
  );
}
