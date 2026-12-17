/**
 * Derived lab numbers — pure functions over attributed rows. Trends
 * and current versions are always derived here, never stored, so a
 * score or revision can never silently rewrite history. Client-safe:
 * no server imports.
 */
import type { EvalScoreLine, RoundMean } from "./board-types";

/** Mean score per round, ascending by round. Every score in the input
 *  is researcher-attributed upstream (scored_by NOT NULL in the DB);
 *  this derivation only averages what researchers recorded. */
export function roundMeans(scores: EvalScoreLine[]): RoundMean[] {
  const byRound = new Map<number, { sum: number; n: number }>();
  for (const s of scores) {
    const cur = byRound.get(s.round) ?? { sum: 0, n: 0 };
    cur.sum += s.score;
    cur.n += 1;
    byRound.set(s.round, cur);
  }
  return [...byRound.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, { sum, n }]) => ({
      round,
      n,
      mean: Math.round((sum / n) * 100) / 100,
    }));
}

/** The current revision of a charter doc = its highest version. */
export function currentVersion<V extends { version: number }>(revisions: V[]): V | null {
  if (revisions.length === 0) return null;
  return revisions.reduce((best, r) => (r.version > best.version ? r : best), revisions[0]);
}

/** Next free charter version = max + 1 (versions are insert-only). */
export function nextVersion<V extends { version: number }>(revisions: V[]): number {
  return revisions.reduce((max, r) => Math.max(max, r.version), 0) + 1;
}

/** Count journal turns per virtue tag, for the tag index. */
export function tagCounts(turns: { virtueTags: string[] }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of turns) {
    for (const tag of t.virtueTags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return counts;
}
