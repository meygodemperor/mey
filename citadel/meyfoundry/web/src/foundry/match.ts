/**
 * Piece-matcher (plan §5 Phase C.7) — catalog index over vendored
 * assets + generated recipes; `rankParts` finds the closest
 * existing part for a design intent (asset-first, generate-second).
 * Pure TS, deterministic scoring.
 *
 * Score: slot match is a hard filter when queried; text/tag token
 * overlap, gender fit, and coverage closeness rank within it.
 * Ties break by id ascending so reports are stable.
 */

export interface CatalogEntry {
  /** recipe id (wearable via pieces.ts) or asset id (catalog only) */
  id: string;
  label: string;
  slot: string;
  gender: "male" | "female" | "any";
  kind: string;
  source: "recipe" | "vendored";
  url?: string;
  tags: string[];
  /** rough body-coverage estimate 0..1 (connective design intent) */
  coverage: number;
}

export interface RankQuery {
  slot?: string;
  text?: string;
  tags?: string[];
  coverage?: number;
  gender?: "male" | "female";
}

export interface RankedEntry {
  entry: CatalogEntry;
  score: number;
}

function tokens(text: string | undefined): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1);
}

function entryTokens(entry: CatalogEntry): Set<string> {
  const set = new Set<string>();
  for (const t of tokens(`${entry.id} ${entry.label} ${entry.slot}`)) set.add(t);
  for (const tag of entry.tags) for (const t of tokens(tag)) set.add(t);
  return set;
}

export function scoreEntry(entry: CatalogEntry, query: RankQuery): number {
  let score = 0;
  if (query.slot) {
    if (entry.slot !== query.slot) return -Infinity;
    score += 100;
  }
  const qTokens = tokens(query.text);
  if (qTokens.length) {
    const eTokens = entryTokens(entry);
    let hits = 0;
    for (const t of qTokens) {
      if (eTokens.has(t)) { score += 12; hits++; }
      else if ([...eTokens].some((e) => e.includes(t) || t.includes(e))) { score += 5; hits++; }
    }
    const hay = `${entry.id} ${entry.label}`.toLowerCase();
    if (hay.includes((query.text ?? "").toLowerCase())) { score += 20; hits++; }
    // a text intent with zero hits is not a candidate (slot-only
    // queries without text still rank the whole slot)
    if (hits === 0) return -Infinity;
  }
  if (query.tags?.length) {
    const eTags = new Set(entry.tags.map((t) => t.toLowerCase()));
    for (const tag of query.tags) {
      if (eTags.has(tag.toLowerCase())) score += 8;
    }
  }
  if (query.gender) {
    if (entry.gender === "any") score += 2;
    else if (entry.gender === query.gender) score += 6;
    else score -= 25;
  }
  if (query.coverage !== undefined) {
    score -= Math.abs(entry.coverage - query.coverage) * 20;
  }
  return score;
}

/** Rank catalog entries for a query (slot is a hard filter). */
export function rankParts(
  catalog: CatalogEntry[],
  query: RankQuery,
): RankedEntry[] {
  const ranked = catalog
    .map((entry) => ({ entry, score: scoreEntry(entry, query) }))
    .filter((r) => Number.isFinite(r.score) && r.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
  return ranked;
}

/** Free-text search over the whole catalog (selector picker). */
export function searchCatalog(
  catalog: CatalogEntry[],
  text: string,
): CatalogEntry[] {
  return rankParts(catalog, { text }).map((r) => r.entry);
}

/** Loop-facing report: one line per ranked candidate for a part intent. */
export function matchReport(catalog: CatalogEntry[], query: RankQuery): string {
  const ranked = rankParts(catalog, query);
  const intent = [
    query.slot ? `slot=${query.slot}` : null,
    query.text ? `text="${query.text}"` : null,
    query.tags?.length ? `tags=${query.tags.join(",")}` : null,
    query.coverage !== undefined ? `coverage=${query.coverage}` : null,
    query.gender ? `gender=${query.gender}` : null,
  ]
    .filter(Boolean)
    .join(" ");
  if (!ranked.length) return `match(${intent}): no candidates`;
  const lines = ranked
    .slice(0, 8)
    .map(
      (r) =>
        `  ${r.entry.id} [${r.entry.source}/${r.entry.kind}] score=${r.score.toFixed(1)} — ${r.entry.label}`,
    );
  return `match(${intent}): ${ranked.length} candidates\n${lines.join("\n")}`;
}
