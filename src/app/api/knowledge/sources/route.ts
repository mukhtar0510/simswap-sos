import type { KnowledgeSource } from "@/types/domain";
import { requireUser } from "@/lib/server/auth";
import { ok, withErrors } from "@/lib/server/respond";
import { knowledgeQuerySchema } from "@/lib/validation/api";

const COLS = "id,organization,title,url,published_at,last_checked_at,source_status,topic_tags,excerpt";

/** GET /api/knowledge/sources?q= - lists non-superseded sources; with q, matches chunk full text or title/organization. */
export const GET = withErrors(async (request) => {
  const { supabase } = await requireUser();
  const { q } = knowledgeQuerySchema.parse({ q: new URL(request.url).searchParams.get("q") ?? undefined });

  if (!q) {
    const { data, error } = await supabase
      .from("knowledge_sources")
      .select(COLS)
      .neq("source_status", "superseded")
      .order("organization")
      .order("title")
      .limit(100);
    if (error) throw error;
    return ok((data ?? []) as unknown as KnowledgeSource[]);
  }

  const { data: chunks, error: cErr } = await supabase
    .from("knowledge_chunks")
    .select("source_id")
    .textSearch("fts", q, { type: "websearch", config: "english" })
    .limit(50);
  if (cErr) throw cErr;
  const ids = [...new Set((chunks ?? []).map((c: { source_id: string }) => c.source_id))];

  // Two separate .ilike() queries (no .or() string building). Wildcards and backslashes are stripped from the term.
  const term = q.replace(/[%_\\*"'.:,()]/g, " ").replace(/\s+/g, " ").trim();
  const like = `%${term}%`;
  const [byText, byTitleRes, byOrgRes] = await Promise.all([
    ids.length
      ? supabase.from("knowledge_sources").select(COLS).in("id", ids).neq("source_status", "superseded")
      : Promise.resolve({ data: [], error: null }),
    term ? supabase.from("knowledge_sources").select(COLS).neq("source_status", "superseded").ilike("title", like).limit(50) : Promise.resolve({ data: [], error: null }),
    term ? supabase.from("knowledge_sources").select(COLS).neq("source_status", "superseded").ilike("organization", like).limit(50) : Promise.resolve({ data: [], error: null }),
  ]);
  if (byText.error) throw byText.error;
  if (byTitleRes.error) throw byTitleRes.error;
  if (byOrgRes.error) throw byOrgRes.error;
  const merged = new Map<string, KnowledgeSource>();
  for (const s of [...(byText.data ?? []), ...(byTitleRes.data ?? []), ...(byOrgRes.data ?? [])] as unknown as KnowledgeSource[]) merged.set(s.id, s);
  return ok([...merged.values()]);
});
