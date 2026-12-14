"use client";

import { useState } from "react";
import { Info, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { useCreateDependency, useDeleteDependency, useUpdateDependency } from "@/lib/api/hooks";
import { errorText } from "@/lib/api/errors";
import { dependencyGroupLabels, dependencyStatusLabels } from "@/lib/labels";
import { IDENTITY_NOTE, NO_SECRETS } from "@/lib/copy";
import { cn } from "@/lib/utils";
import {
  DEPENDENCY_GROUPS,
  DEPENDENCY_STATUSES,
  type DependencyGroup,
  type DependencyStatus,
  type IdentityDependency,
} from "@/types/domain";

const statusCls: Record<DependencyStatus, string> = {
  not_checked: "text-ink-300",
  secured: "text-success-400",
  needs_attention: "text-warning-400",
};

export function IdentityDependencyMap({ incidentId, items }: { incidentId: string; items: IdentityDependency[] }) {
  const create = useCreateDependency(incidentId);
  const update = useUpdateDependency(incidentId);
  const remove = useDeleteDependency(incidentId);
  const [name, setName] = useState("");
  const [group, setGroup] = useState<DependencyGroup>("banking");
  const [err, setErr] = useState<string | null>(null);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return setErr("Enter the name of the service.");
    setErr(null);
    create.mutate(
      { service_name: n, group },
      { onSuccess: () => setName(""), onError: (x) => setErr(errorText(x)) },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="flex gap-2 rounded-card border border-ink-700 bg-ink-850 p-4 text-sm text-ink-200">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-signal-400" strokeWidth={1.75} />
        <span>
          {IDENTITY_NOTE} List services that send codes or alerts to this number, so you can decide what to review first.
          Add service names only. {NO_SECRETS}
        </span>
      </p>

      <Card as="section" aria-label="Add a service">
        <form onSubmit={add} className="grid gap-4 sm:grid-cols-[1fr_16rem_auto] sm:items-end">
          <Field label="Service name" error={err ?? undefined}>
            {(p) => <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. my main bank app" {...p} />}
          </Field>
          <Field label="Group">
            {(p) => (
              <Select value={group} onChange={(e) => setGroup(e.target.value as DependencyGroup)} {...p}>
                {DEPENDENCY_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {dependencyGroupLabels[g]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" loading={create.isPending}>
            <Plus aria-hidden className="size-4" strokeWidth={1.75} />
            Add
          </Button>
        </form>
      </Card>

      {items.length === 0 && (
        <p className="text-sm text-ink-300">Nothing listed yet. Start with the services you would miss most.</p>
      )}

      {DEPENDENCY_GROUPS.map((g) => {
        const inGroup = items.filter((i) => i.group === g);
        if (inGroup.length === 0) return null;
        return (
          <section key={g} aria-labelledby={`grp-${g}`}>
            <SectionTitle as="h3">
              <span id={`grp-${g}`}>{dependencyGroupLabels[g]}</span>
            </SectionTitle>
            <ul className="flex flex-col gap-2">
              {inGroup.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-col gap-3 rounded-card border border-ink-700 bg-ink-850 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-ink-50">{d.service_name}</p>
                    <p className={cn("text-xs", statusCls[d.status])}>{dependencyStatusLabels[d.status]}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor={`st-${d.id}`}>
                      Status for {d.service_name}
                    </label>
                    <Select
                      id={`st-${d.id}`}
                      className="sm:w-64"
                      value={d.status}
                      onChange={(e) => update.mutate({ depId: d.id, body: { status: e.target.value as DependencyStatus } })}
                    >
                      {DEPENDENCY_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {dependencyStatusLabels[s]}
                        </option>
                      ))}
                    </Select>
                    <Button variant="ghost" aria-label={`Remove ${d.service_name}`} onClick={() => remove.mutate(d.id)}>
                      <Trash2 aria-hidden className="size-4" strokeWidth={1.75} />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="text-xs text-ink-400">
        &quot;Recovery steps done&quot; is your own note. SIMSwap SOS cannot check whether an account is safe.
      </p>
    </div>
  );
}
