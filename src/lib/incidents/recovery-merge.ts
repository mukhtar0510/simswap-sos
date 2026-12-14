import type { RecoveryPlanOutput } from "@/lib/ai/schemas";
import type { Priority, SourceCitation } from "@/types/domain";
import type { RecoveryTemplate } from "./recovery-templates";

export interface PlannedAction {
  template_key: string;
  title: string;
  why_it_matters: string;
  prepare: string[];
  priority: Priority;
  source: SourceCitation | null;
}

const MAX_EXTRA_ACTIONS = 4;
const RISKY = [
  /\b\d+\s*(?:hours?|hrs?|days?|weeks?|months?|working days|business days)\b/gi, // timeframes / deadlines
  /https?:\/\/\S+/gi, // URLs
  /\+?\d[\d\s-]{6,}\d/g, // phone-number-like
];

/** True if the text states a deadline, URL or number that does not appear in the supporting passage. */
export function hasUnsupportedClaim(text: string, support: string): boolean {
  const s = support.toLowerCase();
  return RISKY.some((re) => (text.match(re) ?? []).some((m) => !s.includes(m.toLowerCase().trim())));
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);

/**
 * Deterministic merge. Templates are the baseline; the model may reorder them, re-word the explanation
 * and add a few source-backed extras. Titles/priorities of templates are NOT taken from the model, citations
 * must refer to retrieved sources, and explanations with unsupported deadlines/URLs/phone numbers are discarded.
 */
export function mergeRecoveryPlan(
  templates: RecoveryTemplate[],
  ai: RecoveryPlanOutput | null,
  citations: SourceCitation[],
  passageTextBySource: Map<string, string> = new Map(),
): PlannedAction[] {
  const byKey = new Map(templates.map((t) => [t.key, t]));
  const cit = new Map(citations.map((c) => [c.source_id, c]));
  const used = new Set<string>();
  const out: PlannedAction[] = [];
  let extras = 0;

  for (const a of ai?.actions ?? []) {
    const source = a.source_id ? (cit.get(a.source_id) ?? null) : null;
    const support = source ? (passageTextBySource.get(source.source_id) ?? "") : "";
    const explanation = a.why_it_matters && !hasUnsupportedClaim(a.why_it_matters, support) ? a.why_it_matters : null;
    const tpl = a.template_key ? byKey.get(a.template_key) : undefined;
    if (tpl) {
      if (used.has(tpl.key)) continue;
      used.add(tpl.key);
      const prepare = a.prepare.length && !a.prepare.some((p) => hasUnsupportedClaim(p, support)) ? a.prepare : tpl.prepare;
      out.push({ template_key: tpl.key, title: tpl.title, why_it_matters: explanation ?? tpl.why_it_matters, prepare, priority: tpl.priority, source });
    } else if (!a.template_key && source && explanation && extras < MAX_EXTRA_ACTIONS && !hasUnsupportedClaim(a.title, support)) {
      const key = `source:${source.source_id}:${slug(a.title)}`;
      if (used.has(key)) continue;
      used.add(key);
      extras++;
      out.push({
        template_key: key,
        title: a.title,
        why_it_matters: explanation,
        prepare: a.prepare.filter((p) => !hasUnsupportedClaim(p, support)),
        priority: a.priority === "urgent" ? "high" : a.priority,
        source,
      });
    }
  }
  for (const t of templates) {
    if (!used.has(t.key)) out.push({ template_key: t.key, title: t.title, why_it_matters: t.why_it_matters, prepare: t.prepare, priority: t.priority, source: null });
  }
  return out;
}
