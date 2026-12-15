"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Pencil, TriangleAlert } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ErrorState";
import { IncidentStatusBadge } from "@/components/IncidentStatusBadge";
import { useCreateIncident } from "@/lib/api/hooks";
import { confirmationLabels, incidentTypeHints, incidentTypeLabels } from "@/lib/labels";
import { STATUS_NOTE } from "@/lib/copy";
import { caseId, formatDateTime, fromLocalInput } from "@/lib/utils";
import { INCIDENT_TYPES, type Incident } from "@/types/domain";
import { cn } from "@/lib/utils";

const schema = z
  .object({
    incident_type: z.enum(INCIDENT_TYPES, { error: "Choose the option that fits best." }),
    provider_name: z.string().trim().max(80, "Keep this under 80 characters."),
    occurred_at: z.string(),
    not_sure_when: z.boolean(),
    user_description: z
      .string()
      .trim()
      .min(10, "Add a few details (at least 10 characters).")
      .max(4000, "Keep this under 4000 characters."),
    has_number_access: z.enum(["yes", "no", "unsure"]),
    confirmation_state: z.enum(["unconfirmed", "provider_confirmed", "provider_denied"]),
    reference_number: z.string().trim().max(60, "Keep this under 60 characters."),
  })
  .superRefine((v, ctx) => {
    if (!v.not_sure_when) {
      if (!v.occurred_at) {
        ctx.addIssue({ code: "custom", path: ["occurred_at"], message: "Pick a date and time, or tick \"I'm not sure\"." });
      } else if (new Date(v.occurred_at).getTime() > Date.now() + 60_000) {
        ctx.addIssue({ code: "custom", path: ["occurred_at"], message: "That time is in the future." });
      }
    }
    if (v.incident_type === "confirmed_unauthorized_swap" && v.confirmation_state !== "provider_confirmed") {
      ctx.addIssue({
        code: "custom",
        path: ["confirmation_state"],
        message:
          "You chose \"Provider-confirmed\" above. Select that your provider confirmed it, or go back and change the category.",
      });
    }
  });
type Values = z.infer<typeof schema>;

const STEPS: Array<{ title: string; fields: Array<FieldPath<Values>> }> = [
  { title: "What happened", fields: ["incident_type"] },
  { title: "Provider and time", fields: ["provider_name", "occurred_at", "not_sure_when"] },
  { title: "Details", fields: ["user_description", "has_number_access", "confirmation_state", "reference_number"] },
  { title: "Review", fields: [] },
];

const accessLabels = { yes: "Yes, I can still use it", no: "No, I cannot use it", unsure: "I'm not sure" } as const;
const confirmOptions = [
  ["unconfirmed", "No. My provider has not confirmed anything."],
  ["provider_confirmed", "Yes. My provider told me a replacement was made that I did not request."],
  ["provider_denied", "My provider told me no replacement was made."],
] as const;

function RadioCard({
  checked,
  title,
  hint,
  children,
}: {
  checked: boolean;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 rounded-card border p-3.5 transition-[border-color,background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
        checked
          ? "border-accent bg-accent-soft shadow-[0_0_0_1px_var(--accent),0_8px_20px_-14px_rgb(12_125_70/0.55)]"
          : "border-border bg-bg/75 hover:border-control-border hover:shadow-card",
      )}
    >
      {children}
      <span className="flex flex-col">
        <span className="text-sm font-medium text-text">{title}</span>
        {hint && <span className="text-sm text-text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function IncidentForm() {
  const [step, setStep] = useState(0);
  const [created, setCreated] = useState<Incident | null>(null);
  const create = useCreateIncident();
  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      provider_name: "",
      occurred_at: "",
      not_sure_when: false,
      user_description: "",
      has_number_access: "unsure",
      confirmation_state: "unconfirmed",
      reference_number: "",
    },
  });
  const v = useWatch({ control }) as Values;

  async function next() {
    const ok = await trigger(STEPS[step]!.fields);
    if (!ok) return;
    // Picking "provider-confirmed" as a category pre-selects the matching confirmation (user can change it).
    if (step === 0 && v.incident_type === "confirmed_unauthorized_swap" && v.confirmation_state === "unconfirmed") {
      setValue("confirmation_state", "provider_confirmed");
    }
    setStep((s) => s + 1);
  }

  function onSubmit(values: Values) {
    create.mutate(
      {
        incident_type: values.incident_type,
        provider_name: values.provider_name || null,
        occurred_at: values.not_sure_when ? null : fromLocalInput(values.occurred_at),
        occurred_at_uncertain: values.not_sure_when,
        user_description: values.user_description,
        confirmation_state: values.confirmation_state,
        has_number_access: values.has_number_access === "yes" ? true : values.has_number_access === "no" ? false : null,
        reference_number: values.reference_number || null,
      },
      { onSuccess: setCreated },
    );
  }

  if (created) {
    return (
      <div className="flex flex-col gap-5">
        <div className="glass relative overflow-hidden rounded-sheet p-5">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-accent/15 blur-3xl" />
          <p className="relative font-mono text-sm text-text-subtle">CASE FILE</p>
          <p className="relative mt-1 font-mono text-xl font-medium text-text">{caseId(created.id)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <IncidentStatusBadge status={created.status} />
            <span className="text-sm text-text-muted">{confirmationLabels[created.confirmation_state]}</span>
          </div>
          <p className="mt-3 text-sm text-text-muted">{STATUS_NOTE}</p>
        </div>
        <Card>
          <h2 className="text-lg font-semibold text-text">Next safe action</h2>
          <p className="mt-2 text-sm text-text">
            Open your case file and generate the recovery checklist. If you can, contact your provider through its
            official channel: its official app, website or store. Do not use links or phone numbers from unexpected
            messages.
          </p>
          <p className="mt-2 text-sm text-text-muted">
            This is a record of what you reported. It is not a diagnosis, and SIMSwap SOS does not contact your provider
            for you.
          </p>
        </Card>
        <Link href={`/incidents/${created.id}`} className={buttonClasses("primary", "self-start")}>
          Open case file
          <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
        </Link>
      </div>
    );
  }

  const sensitive = /\b(password|pin|otp|bvn|cvv)\b/i.test(v.user_description ?? "");

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div>
        <p className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs text-text-muted" aria-live="polite">
          <span className="pulse-dot inline-block size-1.5 rounded-full bg-accent" aria-hidden />
          Step {step + 1} of {STEPS.length}
        </p>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span
              key={s.title}
              className={cn(
                "h-1.5 flex-1 rounded-control transition-colors duration-300",
                i <= step ? "bg-accent shadow-[0_0_8px_rgb(12_125_70/0.35)]" : "bg-surface-2",
              )}
            />
          ))}
        </div>
        <h2 className="mt-3 text-lg font-semibold tracking-tight text-text">{STEPS[step]!.title}</h2>
      </div>

      {step === 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-text-muted">Choose the closest match. You can change it later.</legend>
          {INCIDENT_TYPES.map((t) => (
            <RadioCard key={t} checked={v.incident_type === t} title={incidentTypeLabels[t]} hint={incidentTypeHints[t]}>
              <input type="radio" value={t} className="mt-1 size-4 accent-accent" {...register("incident_type")} />
            </RadioCard>
          ))}
          {errors.incident_type && (
            <p role="alert" className="text-sm text-danger">
              {errors.incident_type.message}
            </p>
          )}
        </fieldset>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-5">
          <Field label="Mobile provider" optional hint="The network on the SIM, for example the name on your SIM card.">
            {(p) => <Input autoComplete="off" {...p} {...register("provider_name")} />}
          </Field>
          <Field label="When did you first notice?" error={errors.occurred_at?.message}>
            {(p) => <Input type="datetime-local" disabled={v.not_sure_when} {...p} {...register("occurred_at")} />}
          </Field>
          <label className="flex min-h-11 items-center gap-3 text-sm text-text">
            <input
              type="checkbox"
              className="size-4 accent-accent"
              {...register("not_sure_when", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  if (e.target.checked) setValue("occurred_at", "");
                },
              })}
            />
            I&apos;m not sure when it happened
          </label>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-6">
          <Field
            label="What did you notice?"
            hint="For example: lost signal, texts or calls missing, alerts about a SIM change you did not ask for."
            error={errors.user_description?.message}
          >
            {(p) => <Textarea rows={5} {...p} {...register("user_description")} />}
          </Field>
          {sensitive && (
            <p className="flex gap-2 rounded-control border border-warning-border bg-warning-soft p-3 text-sm text-warning">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              This mentions a password, PIN, OTP or BVN. Describe what happened without including the actual values.
            </p>
          )}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-text">Can you still use your number?</legend>
            {(Object.keys(accessLabels) as Array<keyof typeof accessLabels>).map((k) => (
              <RadioCard key={k} checked={v.has_number_access === k} title={accessLabels[k]}>
                <input type="radio" value={k} className="mt-0.5 size-4 accent-accent" {...register("has_number_access")} />
              </RadioCard>
            ))}
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-text">Has your provider confirmed a SIM replacement?</legend>
            {confirmOptions.map(([k, label]) => (
              <RadioCard key={k} checked={v.confirmation_state === k} title={label}>
                <input type="radio" value={k} className="mt-0.5 size-4 accent-accent" {...register("confirmation_state")} />
              </RadioCard>
            ))}
            {errors.confirmation_state && (
              <p role="alert" className="text-sm text-danger">
                {errors.confirmation_state.message}
              </p>
            )}
            <p className="text-xs text-text-muted">
              We only record this as confirmed if you select it. Nothing here is confirmed by SIMSwap SOS.
            </p>
          </fieldset>

          <Field
            label="Provider reference number"
            optional
            hint="Only a ticket or reference number. Never a PIN, OTP, card number or password."
            error={errors.reference_number?.message}
          >
            {(p) => <Input autoComplete="off" className="font-mono" {...p} {...register("reference_number")} />}
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-text-muted">Check what you are about to save. You can edit any part.</p>
          <ReviewBlock title="What happened" onEdit={() => setStep(0)}>
            {v.incident_type ? incidentTypeLabels[v.incident_type] : "—"}
          </ReviewBlock>
          <ReviewBlock title="Provider and time" onEdit={() => setStep(1)}>
            {v.provider_name || "Provider not given"}
            <br />
            <span className="font-mono text-sm">
              {v.not_sure_when ? "Not sure when" : formatDateTime(fromLocalInput(v.occurred_at))}
            </span>
          </ReviewBlock>
          <ReviewBlock title="Details" onEdit={() => setStep(2)}>
            <span className="whitespace-pre-wrap">{v.user_description}</span>
            <br />
            Number access: {accessLabels[v.has_number_access]}
            <br />
            Provider confirmation: {confirmationLabels[v.confirmation_state]}
            <br />
            Reference: <span className="font-mono">{v.reference_number || "none"}</span>
          </ReviewBlock>
          <p className="text-sm text-text-muted">{STATUS_NOTE}</p>
          {create.error && <ErrorState error={create.error} title="Could not save your record" />}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <Button onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
            Back
          </Button>
        ) : (
          <Link href="/dashboard" className={buttonClasses("ghost")}>
            Cancel
          </Link>
        )}
        {step < STEPS.length - 1 ? (
          <Button variant="primary" onClick={next}>
            Continue
            <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
          </Button>
        ) : (
          <Button type="submit" variant="primary" loading={create.isPending}>
            Save incident record
          </Button>
        )}
      </div>
    </form>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="surface-card rounded-card p-4">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-sm font-medium text-text-muted">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm text-accent-strong hover:bg-surface-2"
        >
          <Pencil aria-hidden className="size-3.5" strokeWidth={1.75} />
          Edit<span className="sr-only"> {title}</span>
        </button>
      </div>
      <p className="text-sm text-text">{children}</p>
    </div>
  );
}
