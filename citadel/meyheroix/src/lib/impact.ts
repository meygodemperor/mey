import type { LedgerKind, LedgerRow } from "./types";

/**
 * Impact Score derivation — the single source of truth.
 * A hero's score is ALWAYS the sum of their append-only ledger rows;
 * there is no stored score column anywhere to drift against it.
 * Weights (minted by route handlers, never typed into a profile):
 *   deed_verified       deed.impact_points (seeded deeds 90–320, logged 50)
 *   objective_completed objective.points
 *   challenge_completed challenge.bonus_points
 *   support_received    2  (weighted less, by design)
 *   inspired_received   1  (weighted less, by design)
 */
export const LEDGER_WEIGHTS = {
  deed_verified: "Deeds verified",
  objective_completed: "Challenge objectives",
  challenge_completed: "Challenges completed",
  support_received: "Support received",
  inspired_received: "Inspired received",
} as const satisfies Record<LedgerKind, string>;

export const SUPPORT_POINTS = 2;
export const INSPIRED_POINTS = 1;
export const LOGGED_DEED_POINTS = 50;

export function summarizeLedger(rows: Pick<LedgerRow, "kind" | "points">[]): {
  total: number;
  byKind: Record<LedgerKind, number>;
} {
  const byKind: Record<LedgerKind, number> = {
    deed_verified: 0,
    objective_completed: 0,
    challenge_completed: 0,
    support_received: 0,
    inspired_received: 0,
  };
  let total = 0;
  for (const r of rows) {
    byKind[r.kind] += r.points;
    total += r.points;
  }
  return { total, byKind };
}

export function kindLabel(kind: LedgerKind): string {
  return LEDGER_WEIGHTS[kind];
}
