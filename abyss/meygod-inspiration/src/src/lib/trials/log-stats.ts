import type { TrainingCast } from "./log";

/** The hero's ledger totals, ported from the altar's stats.ts: pure
 * functions of the casts, never stored. A deed counts toward the chain
 * only when truly kept — completed with a real seated duration of a
 * minute or more. Manual entry-form seals are marks, not sits. Display
 * only: never fed into scores (dynamic scoring comes with the backend). */

function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Filter casts to one rite's chain path, e.g. "trials/training/meditation". */
export function riteCasts(casts: readonly TrainingCast[], spellKey: string): TrainingCast[] {
  return casts.filter((c) => c.spellKey === spellKey);
}

/** The completed sits that count toward a chain — a real seated duration. */
export function keptCasts(casts: readonly TrainingCast[]): TrainingCast[] {
  return casts.filter(
    (c) => c.status === "completed" && c.durationSeconds !== null && c.durationSeconds >= 60,
  );
}

/** Current streak in days — consecutive days with a kept sit. Today may
 * be empty without breaking the chain; the walk starts from yesterday. */
export function computeStreak(casts: readonly TrainingCast[]): number {
  const kept = keptCasts(casts);
  if (kept.length === 0) return 0;
  const days = new Set(kept.map((c) => dayKey(c.castAt)));
  const cursor = new Date();
  if (!days.has(dayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Today's casts — the light log above Hero Training. */
export function todayCasts(casts: readonly TrainingCast[]): TrainingCast[] {
  const key = dayKey(Date.now());
  return casts.filter((c) => dayKey(c.castAt) === key);
}

/** Total seated minutes across kept casts. */
export function totalSeatedMinutes(casts: readonly TrainingCast[]): number {
  return keptCasts(casts).reduce((sum, c) => sum + (c.durationSeconds ?? 0) / 60, 0);
}
