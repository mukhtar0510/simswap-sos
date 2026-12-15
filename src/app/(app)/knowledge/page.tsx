"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Field, Input } from "@/components/ui/input";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { SourceCitation } from "@/components/SourceCitation";
import { useSources } from "@/lib/api/hooks";
import { AI_NOTICE } from "@/lib/copy";

export default function KnowledgePage() {
  const [q, setQ] = useState("");
  const { data, isLoading, error, refetch, isRefetching } = useSources(q);

  return (
    <div className="flex flex-col gap-6">
      <div className="glass relative animate-rise overflow-hidden rounded-sheet p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Knowledge centre</p>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-text sm:text-2xl">Sources</h1>
          <p className="mt-2 max-w-prose text-sm leading-6 text-text-muted">
            Official pages that guidance in your checklist can point to. Always open the source and check it is current
            before you rely on it. {AI_NOTICE}
          </p>
        </div>
      </div>

      <Field label="Search sources" className="sm:max-w-md">
        {(p) => (
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-subtle" strokeWidth={1.75} />
            <Input type="search" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. complaint, bank" {...p} />
          </div>
        )}
      </Field>

      {isLoading && <p role="status" className="text-sm text-text-muted">Loading sources…</p>}
      {data && data.length > 0 && (
        <p className="font-mono text-xs text-text-subtle">
          {data.length} source{data.length === 1 ? "" : "s"}
        </p>
      )}
      {error && <ErrorState error={error} title="Could not load sources" onRetry={() => refetch()} retrying={isRefetching} />}
      {data && data.length === 0 && (
        <EmptyState title="No sources match your search">Try a different word, or clear the search box.</EmptyState>
      )}
      {data && data.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((s) => (
            <li key={s.id}>
              <SourceCitation
                citation={{
                  source_id: s.id,
                  organization: s.organization,
                  title: s.title,
                  url: s.url,
                  section: null,
                  excerpt: s.excerpt,
                  last_checked_at: s.last_checked_at,
                  source_status: s.source_status,
                }}
              />
              {s.topic_tags.length > 0 && (
                <p className="mt-1.5 px-1 font-mono text-xs text-text-subtle">{s.topic_tags.join(" · ")}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
