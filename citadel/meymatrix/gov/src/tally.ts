/**
 * @meymatrix/gov tally evaluation (PLAN §8.2): quorum + threshold per matter
 * type over resolved votes. Unused weight never reaches here — it is
 * excluded from every denominator (clause 32.3).
 */
import { requiredQuorum } from "./policy.ts";
import type { MatterType, ResolvedVote, TallyResult } from "./types.ts";

export interface EvaluateTallyInput {
  matterType: MatterType;
  /** Distinct heroes on the matter's scope roll. */
  rollCount: number;
  resolved: ResolvedVote[];
}

/**
 * Sum resolved weight by choice. Participants is the resolved count; quorum
 * is met when participants reach the required quorum for the matter type.
 * Majority passes when forWeight exceeds againstWeight (abstentions are
 * excluded from the comparison). Two-thirds passes when
 * forWeight * 3 >= (forWeight + againstWeight) * 2 with at least one cast
 * (for/against) vote — an all-abstain tally never passes.
 */
export function evaluateTally(input: EvaluateTallyInput): TallyResult {
  let forWeight = 0;
  let againstWeight = 0;
  let abstainWeight = 0;
  for (const vote of input.resolved) {
    if (vote.choice === "for") forWeight += vote.effectiveWeight;
    else if (vote.choice === "against") againstWeight += vote.effectiveWeight;
    else abstainWeight += vote.effectiveWeight;
  }
  const participants = input.resolved.length;
  const quorum = requiredQuorum(input.matterType, input.rollCount);
  const quorumMet = participants >= quorum.participants;
  const casts = forWeight + againstWeight;
  const passed =
    quorum.passRule === "majority"
      ? forWeight > againstWeight
      : casts > 0 && forWeight * 3 >= casts * 2;
  return {
    forWeight,
    againstWeight,
    abstainWeight,
    participants,
    turnoutWeight: forWeight + againstWeight + abstainWeight,
    quorumMet,
    outcome: !quorumMet ? "no-quorum" : passed ? "passed" : "failed",
  };
}
