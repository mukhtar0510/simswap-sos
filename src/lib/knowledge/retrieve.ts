import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SourceCitation, SourceStatus } from "@/types/domain";
import type { SourcePassage } from "@/lib/ai/types";

export interface RetrievalResult {
  citations: SourceCitation[];
  passages: SourcePassage[];
}

interface ChunkRow {
  id: string;
  section: string | null;
  chunk_text: string;
  source: {
    id: string;
    organization: string;
    title: string;
    url: string;
    last_checked_at: string;
    source_status: SourceStatus;
  };
}

/** Builds a websearch query from safe keywords (never raw user text). Terms are OR-ed. */
export function buildQuery(terms: string[]): string {
  const clean = terms
    .flatMap((t) => t.toLowerCase().split(/[^a-z0-9]+/))
    .filter((t) => t.length > 2);
  return [...new Set(clean)].slice(0, 12).join(" or ");
}

/**
 * Full-text retrieval over knowledge_chunks (websearch_to_tsquery).
 * Only 'current' and 'needs_review' sources are returned; callers label needs_review in the UI.
 * Returns empty arrays when nothing matches: the AI layer must then answer as general guidance.
 */
export async function retrieveSources(
  supabase: SupabaseClient,
  terms: string[],
  limit = 5,
): Promise<RetrievalResult> {
  const query = buildQuery(terms);
  if (!query) return { citations: [], passages: [] };

  const { data, error } = await supabase
    .from("knowledge_chunks")
    .select(
      "id, section, chunk_text, source:knowledge_sources!inner(id, organization, title, url, last_checked_at, source_status)",
    )
    .textSearch("fts", query, { type: "websearch", config: "english" })
    .in("source.source_status", ["current", "needs_review"])
    .limit(limit * 3);
  if (error || !data) return { citations: [], passages: [] };

  const rows = data as unknown as ChunkRow[];
  const citations: SourceCitation[] = [];
  const passages: SourcePassage[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const s = row.source;
    if (!s) continue;
    const key = `${s.id}:${row.section ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // Prefer 'current' sources first (stable sort below).
    citations.push({
      source_id: s.id,
      organization: s.organization,
      title: s.title,
      url: s.url,
      section: row.section,
      excerpt: row.chunk_text.slice(0, 400),
      last_checked_at: s.last_checked_at,
      source_status: s.source_status,
    });
    passages.push({
      source_id: s.id,
      organization: s.organization,
      title: s.title,
      section: row.section,
      text: row.chunk_text.slice(0, 1500),
      source_status: s.source_status,
    });
  }
  const rank = (c: SourceCitation) => (c.source_status === "current" ? 0 : 1);
  const order = citations.map((c, i) => i).sort((a, b) => rank(citations[a]) - rank(citations[b]) || a - b).slice(0, limit);
  return { citations: order.map((i) => citations[i]), passages: order.map((i) => passages[i]) };
}

/** Search terms for an incident (fixed vocabulary + provider name), never free text. */
export function termsForIncident(incidentType: string, providerName: string | null, extra: string[] = []): string[] {
  const base = ["sim", "replacement", "complaint", "provider"];
  if (incidentType === "lost_or_stolen_phone") base.push("lost", "stolen", "blocking");
  if (incidentType === "network_outage") base.push("outage", "service");
  return [...base, ...(providerName ? [providerName] : []), ...extra];
}
