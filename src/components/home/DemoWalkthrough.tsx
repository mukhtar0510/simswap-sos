"use client";

import { useState } from "react";
import {
  Bot,
  Check,
  FileCheck2,
  FileText,
  ImageUp,
  ListChecks,
  Mail,
  MessageSquareText,
  Pencil,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProvenanceTag } from "@/components/ProvenanceTag";
import { cn } from "@/lib/utils";

type StepId = "report" | "upload" | "read" | "summary" | "services" | "checklist" | "complaint";

interface Step {
  id: StepId;
  label: string;
  icon: LucideIcon;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    id: "report",
    label: "Write it down",
    icon: FileText,
    title: "Start with what you know",
    body: "Create a case and type what happened in your own words. Add the provider, a date if you have one, and any reference number. You can add more later.",
  },
  {
    id: "upload",
    label: "Add screenshots",
    icon: ImageUp,
    title: "Add screenshots and files",
    body: "Upload a chat screenshot, an email, a provider SMS, a PDF or a text file. You can also paste a screenshot or add a typed note.",
  },
  {
    id: "read",
    label: "AI reads files",
    icon: FileCheck2,
    title: "AI reads the files for you",
    body: "AI pulls out details such as the provider name, dates and reference numbers. Each detail is marked Read by AI and waits for you to accept, change or reject it.",
  },
  {
    id: "summary",
    label: "Check summary",
    icon: Bot,
    title: "Get a summary you can check",
    body: "AI creates a summary of what you reported, what is uncertain, what is done and what is missing. Check it against your records. It does not confirm a SIM replacement.",
  },
  {
    id: "services",
    label: "Map services",
    icon: ShieldCheck,
    title: "List services that use your number",
    body: "Add the accounts that depend on your number, such as banking, email and messaging. This is your own list. It is not an automated scan.",
  },
  {
    id: "checklist",
    label: "Get a checklist",
    icon: ListChecks,
    title: "Follow a checklist with sources",
    body: "AI drafts a short recovery checklist ordered by urgency. Each step shows an official source, or says it has none. You do each step yourself.",
  },
  {
    id: "complaint",
    label: "Prepare a complaint",
    icon: Mail,
    title: "Generate a draft, change it, send it yourself",
    body: "AI writes a complaint draft for a provider, bank or regulator. You check it, change what is wrong, then send it through the official channel.",
  },
];

function Preview({ step }: { step: StepId }) {
  if (step === "report") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-accent-border bg-accent-soft text-accent-strong">
            Case SOS-7F3A
          </Badge>
          <ProvenanceTag provenance="reported" />
        </div>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="rounded-control border border-border bg-bg/70 p-3">
            <dt className="text-xs text-text-subtle">Provider</dt>
            <dd className="mt-0.5 font-medium text-text">MTN</dd>
          </div>
          <div className="rounded-control border border-border bg-bg/70 p-3">
            <dt className="text-xs text-text-subtle">When</dt>
            <dd className="mt-0.5 font-medium text-text">Today, about 08:15</dd>
          </div>
        </dl>
        <div className="rounded-control border border-border bg-bg/70 p-3 text-sm text-text">
          My phone showed &quot;No service&quot; this morning. Later I got an email about a SIM change I did not request.
        </div>
      </div>
    );
  }

  if (step === "upload") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 rounded-card border border-dashed border-control-border bg-bg/60 p-4">
          <ImageUp aria-hidden className="size-5 shrink-0 text-accent-strong" strokeWidth={1.75} />
          <div className="text-sm">
            <p className="font-medium text-text">Drop a screenshot here</p>
            <p className="text-xs text-text-muted">PNG, JPEG, WebP, PDF or TXT · up to 4 MB each</p>
          </div>
        </div>
        <ul className="flex flex-col gap-2">
          {[
            { name: "provider-sms.png", icon: MessageSquareText, label: "Added by you" },
            { name: "bank-email.pdf", icon: Mail, label: "Added by you" },
          ].map((item) => (
            <li
              key={item.name}
              className="flex flex-wrap items-center gap-2 rounded-control border border-border bg-bg/70 px-3 py-2 text-sm"
            >
              <item.icon aria-hidden className="size-4 text-text-muted" strokeWidth={1.75} />
              <span className="font-mono text-xs text-text">{item.name}</span>
              <ProvenanceTag provenance="reported" label={item.label} />
            </li>
          ))}
        </ul>
        <p className="text-xs text-text-muted">You can also paste a copied screenshot, or add a typed note.</p>
      </div>
    );
  }

  if (step === "read") {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-text-muted">AI read these from your files. Check each one.</p>
        <ul className="flex flex-col gap-2">
          {[
            ["Provider name", "MTN", "pending"],
            ["Reference number", "SIM-4821", "accepted"],
            ["Event date", "2026-12-16", "corrected"],
          ].map(([field, value, state]) => (
            <li key={field} className="rounded-control border border-border bg-bg/70 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-text-muted">{field}</span>
                {state === "corrected" ? (
                  <ProvenanceTag provenance="reported" label="Changed by you" icon={Pencil} />
                ) : (
                  <ProvenanceTag provenance="extracted" />
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-text">{value}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-control border border-border-strong px-2 py-1 text-xs text-text">
                  <Check aria-hidden className="size-3" /> Accept
                </span>
                <span className="inline-flex items-center gap-1 rounded-control border border-border-strong px-2 py-1 text-xs text-text">
                  <Pencil aria-hidden className="size-3" /> Change
                </span>
                <span className="inline-flex items-center gap-1 rounded-control border border-border-strong px-2 py-1 text-xs text-text">
                  <X aria-hidden className="size-3" /> Reject
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (step === "summary") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ProvenanceTag provenance="ai_suggestion" />
          <span className="font-mono text-xs text-text-muted">Example model output</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ["What you reported", "No service, then an email about a SIM change."],
            ["Still uncertain", "The provider has not confirmed the change."],
            ["Missing", "Complaint reference number."],
            ["Done so far", "Case opened. Screenshot uploaded."],
          ].map(([title, text]) => (
            <div key={title} className="rounded-control border border-border bg-bg/70 p-3">
              <p className="text-xs font-medium text-text-muted">{title}</p>
              <p className="mt-1 text-sm text-text">{text}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-text-muted">
          AI can be wrong. Check the summary against your records and official sources.
        </p>
      </div>
    );
  }

  if (step === "services") {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-text-muted">Your list. It is not an automated scan of your accounts.</p>
        <ul className="flex flex-col gap-2">
          {[
            ["Banking app", "Needs attention", "border-danger-border bg-danger-soft text-danger"],
            ["Primary email", "Recovery steps done (you confirmed)", "border-accent-border bg-accent-soft text-accent-strong"],
            ["Messaging app", "Not checked yet", "border-border-strong text-text-muted"],
          ].map(([name, state, cls]) => (
            <li
              key={name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-bg/70 px-3 py-2 text-sm"
            >
              <span className="font-medium text-text">{name}</span>
              <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", cls)}>{state}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (step === "checklist") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span className="font-mono text-text">1 of 4 done</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full w-1/4 rounded-full bg-accent" />
          </div>
        </div>
        <ul className="flex flex-col gap-2">
          <li className="rounded-control border border-border bg-bg/70 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-text">Ask your provider to block the SIM</span>
              <ProvenanceTag provenance="official_source" />
            </div>
            <p className="mt-1 text-xs text-text-muted">Official source attached. You contact the provider yourself.</p>
          </li>
          <li className="rounded-control border border-border bg-bg/70 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-text">Change your main email password</span>
              <ProvenanceTag provenance="ai_suggestion" />
            </div>
            <p className="mt-1 text-xs text-text-muted">General guidance. No official source attached.</p>
          </li>
        </ul>
        <p className="text-xs text-text-muted">SIMSwap SOS does not carry out any of these steps for you.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ProvenanceTag provenance="ai_suggestion" />
        <ProvenanceTag provenance="reported" label="Changed by you" icon={Pencil} />
      </div>
      <div className="rounded-control border border-border bg-bg/70 p-3 text-sm">
        <p className="text-xs text-text-muted">Subject</p>
        <p className="mt-0.5 font-medium text-text">Complaint: unauthorized SIM replacement on my line</p>
        <p className="mt-3 text-xs text-text-muted">Draft</p>
        <p className="mt-1 leading-6 text-text">
          Dear MTN, my line showed no service on 16 December 2026. I did not request a SIM change. Please confirm the
          change and give me a complaint reference number.
        </p>
      </div>
      <p className="text-xs text-text-muted">
        Check every detail. Change anything that is wrong. You submit it yourself through the official channel.
      </p>
    </div>
  );
}

export function DemoWalkthrough() {
  const [active, setActive] = useState<StepId>("report");
  const step = STEPS.find((s) => s.id === active) ?? STEPS[0]!;
  const index = STEPS.findIndex((s) => s.id === step.id);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <ol className="flex flex-col gap-2" aria-label="Demo steps">
        {STEPS.map((item, i) => {
          const isActive = item.id === active;
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setActive(item.id)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-card border px-3 py-2 text-left transition-[background-color,border-color,box-shadow] duration-200 ease-out",
                  isActive
                    ? "border-accent-border bg-accent-soft text-text shadow-card"
                    : "border-border bg-card text-text-muted hover:border-control-border hover:text-text",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-control border font-mono text-xs font-medium",
                    isActive
                      ? "border-accent-border bg-bg text-accent-strong"
                      : "border-border bg-surface-2 text-text-muted",
                  )}
                >
                  {i + 1}
                </span>
                <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div
        id="demo-panel"
        role="region"
        aria-label={`Demo step ${index + 1}: ${step.title}`}
        aria-live="polite"
        className="surface-card flex flex-col gap-4 rounded-sheet p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-accent-border bg-accent-soft text-accent-strong">
            Step {index + 1} of {STEPS.length}
          </Badge>
          <span className="text-xs text-text-muted">Example data only</span>
        </div>
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-text">{step.title}</h3>
          <p className="mt-1 text-sm leading-6 text-text-muted">{step.body}</p>
        </div>
        <div className="rounded-card border border-border bg-surface/60 p-4">
          <Preview step={step.id} />
        </div>
      </div>
    </div>
  );
}
