"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  ImageIcon,
  MessageSquareText,
  Mail,
  Paperclip,
  RotateCw,
  StickyNote,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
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
import { isDemoMode } from "@/lib/supabase/config";
import { cn, formatBytes, formatDateTime, fromLocalInput } from "@/lib/utils";
import type { Evidence } from "@/types/domain";

export const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"] as const;
export const MAX_BYTES = 4 * 1024 * 1024;

const QUICK_LABELS = [
  { label: "Chat screenshot", icon: MessageSquareText },
  { label: "Email screenshot", icon: Mail },
  { label: "Provider SMS", icon: MessageSquareText },
  { label: "Other", icon: FileText },
] as const;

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

/**
 * Phone screenshots can be larger than the 4 MB upload limit. If an image is over 3.5 MB,
 * shrink it in the browser and re-encode to WebP before upload. The original is used on failure.
 */
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (file.size <= 3.5 * 1024 * 1024) return file;
  try {
    const url = URL.createObjectURL(file);
    let img: HTMLImageElement;
    try {
      img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode failed"));
        el.src = url;
      });
    } finally {
      URL.revokeObjectURL(url);
    }
    const scale = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
    if (!blob || blob.size >= file.size || blob.size > MAX_BYTES) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export function EvidenceUploader({ incidentId, evidence }: { incidentId: string; evidence: Evidence[] }) {
  const qc = useQueryClient();
  const del = useDeleteEvidence(incidentId);
  const inputRef = useRef<HTMLInputElement>(null);
  const demo = isDemoMode();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [description, setDescription] = useState("");
  const [eventAt, setEventAt] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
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

  async function addFiles(files: File[]) {
    setFileError(null);
    for (const original of files) {
      const file = await shrinkImage(original);
      const problem = checkFile(file);
      if (problem) {
        setFileError(`${original.name}: ${problem}`);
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

  // Keep the newest addFiles for the window paste listener without re-binding on every render.
  const addFilesRef = useRef(addFiles);
  useEffect(() => {
    addFilesRef.current = addFiles;
  });

  // Paste a copied screenshot (Ctrl+V / Cmd+V) anywhere outside a text field.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (files.length === 0) return;
      e.preventDefault();
      void addFilesRef.current(files);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  function onPick(files: FileList | null) {
    if (!files) return;
    void addFiles(Array.from(files));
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
        <div>
          <SectionTitle as="h3" className="mb-1">
            Add a screenshot or file
          </SectionTitle>
          <p className="text-sm leading-6 text-text-muted">
            Upload a screenshot of a chat, an email or a provider message. AI reads the text and creates details for
            you to check, so you do not need to copy and paste messages by hand.
          </p>
        </div>
        <p role="note" className="flex gap-2 rounded-control border border-warning-border bg-warning-soft p-3 text-sm text-warning">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          {UPLOAD_WARNING}
        </p>

        <div>
          <p className="mb-2 text-sm font-medium text-text">What is this?</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {QUICK_LABELS.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => setDescription(label)}
                aria-pressed={description === label}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150",
                  description === label
                    ? "border-accent bg-accent-soft text-accent-strong"
                    : "border-border bg-bg/70 text-text-muted hover:border-control-border hover:text-text",
                )}
              >
                <Icon aria-hidden className="size-3.5" strokeWidth={1.75} />
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Describe it" optional hint="For example: chat screenshot from my provider.">
              {(p) => (
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Chat screenshot"
                  {...p}
                />
              )}
            </Field>
            <Field label="Date it relates to" optional>
              {(p) => <Input type="datetime-local" value={eventAt} onChange={(e) => setEventAt(e.target.value)} {...p} />}
            </Field>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) onPick(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center gap-3 rounded-card border border-dashed p-5 text-center transition-[border-color,background-color] duration-200",
            dragging
              ? "border-accent bg-accent-soft"
              : "border-border-strong bg-bg/60 hover:border-accent/70 hover:bg-accent-soft/40",
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-card bg-accent-soft text-accent-strong">
            <Upload aria-hidden className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-sm font-medium text-text">Drop a screenshot here, or choose a file</p>
            <p className="mt-1 text-xs leading-5 text-text-muted">
              Chat screenshots, email screenshots, provider messages, PDFs or plain text. PNG, JPEG, WebP, PDF or TXT.
              Up to 4 MB each.
            </p>
          </div>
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
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-border-strong bg-bg px-4 text-sm font-medium text-text shadow-[0_1px_2px_rgb(14_22_38/0.06)] transition-[border-color,background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-accent hover:bg-accent-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
          >
            <Upload aria-hidden className="size-4" strokeWidth={1.75} />
            Choose files
          </label>
          <p className="text-xs text-text-subtle">
            Tip: copy a screenshot, then press Ctrl+V (or paste on a phone) to add it here. Large images are shrunk
            automatically.
          </p>
        </div>

        {demo && (
          <p className="rounded-control border border-border bg-surface px-3 py-2 text-xs leading-5 text-text-muted">
            Demo mode stores the image as evidence, but the demo AI does not read image text. Connect an AI key to let the
            AI read chat and email screenshots.
          </p>
        )}

        {fileError && (
          <p role="alert" className="text-sm text-danger">
            {fileError}
          </p>
        )}
        {queue.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Uploads in progress">
            {queue.map((it) => (
              <li key={it.key} className="glass rounded-card p-3">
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
                    <div className="progress-fill h-full rounded-control transition-[width] duration-150 ease-out" style={{ width: `${it.progress}%` }} />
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
            Screenshots of provider messages, chats, emails about a SIM change, or a short note about what you saw all
            help.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {evidence.map((e) => (
              <li key={e.id} className="surface-card lift rounded-card p-4">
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
                      <ProvenanceTag
                        provenance={e.provenance}
                        label={e.provenance === "reported" && e.file_name ? "Added by you" : undefined}
                      />
                      <span className="text-xs text-text-muted">{extractionStatusLabels[e.extraction_status]}</span>
                      {e.extraction_confidence && <ConfidenceTag confidence={e.extraction_confidence} />}
                      {e.size_bytes !== null && <span className="font-mono text-xs text-text-subtle">{formatBytes(e.size_bytes)}</span>}
                      <span className="font-mono text-xs text-text-subtle">
                        {e.event_at ? `Dated ${formatDateTime(e.event_at)}` : `Added ${formatDateTime(e.created_at)}`}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      del.reset();
                      setToDelete(e);
                    }}
                    aria-label={`Remove ${e.file_name ?? "note"}`}
                  >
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
              onClick={() => toDelete && del.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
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
