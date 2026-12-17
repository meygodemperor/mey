/**
 * @meymatrix/academy matching (PLAN §5.4): which guides are relevant to the
 * surface a reader is on, ranked by tag overlap, plus dossier assembly.
 * Matching only ever selects guidance to show — it never gates anything.
 */
import type { Dossier, Guide, GuideContext } from "./types.ts";

/**
 * Guides whose surfaces include ctx.surface, scored by distinct tag overlap
 * with ctx.tags (descending), ties keeping the guides' original order.
 * Guides with empty surfaces never match. At most `limit` guides (default 3).
 */
export function matchGuides(
  guides: readonly Guide[],
  ctx: GuideContext,
  limit = 3,
): Guide[] {
  const wanted = new Set(ctx.tags ?? []);
  const scored = guides
    .map((guide, index) => {
      if (!guide.surfaces.includes(ctx.surface)) return null;
      let score = 0;
      for (const tag of wanted) {
        if (guide.tags.includes(tag)) score += 1;
      }
      return { guide, index, score };
    })
    .filter((entry) => entry !== null)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, Math.max(0, limit)).map((entry) => entry.guide);
}

export interface AssembleDossierInput {
  title: string;
  summary: string;
  affected?: string;
  guides: readonly Guide[];
  context: GuideContext;
  /** Guide cap for the explainer; defaults to matchGuides' 3. */
  limit?: number;
}

/**
 * Assemble a dossier: the context-matched guides become the explainer (ids
 * in matched order), and clauseRefs is the sorted, deduped union of the
 * explainer guides' clause references.
 */
export function assembleDossier(input: AssembleDossierInput): Dossier {
  const explainer = matchGuides(input.guides, input.context, input.limit);
  const clauseSet = new Set<number>();
  for (const guide of explainer) {
    for (const ref of guide.clauseRefs ?? []) clauseSet.add(ref);
  }
  return {
    title: input.title,
    summary: input.summary,
    affected: input.affected,
    guideIds: explainer.map((guide) => guide.id),
    clauseRefs: [...clauseSet].sort((a, b) => a - b),
    explainer,
  };
}
