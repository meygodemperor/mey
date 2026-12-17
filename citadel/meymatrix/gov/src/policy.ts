/**
 * @meymatrix/gov policy — named, versioned constants (PLAN §8.1-8.2).
 * Tunables live here only; a policy change is a version bump, never a silent edit.
 */
import type {
  MatterType,
  PassRule,
  QuorumResult,
  Realm,
  VoterEvidence,
  WeightFactors,
} from "./types.ts";

/** Weight policy v1: clause-30 1-100 weighting, transparent per voter. */
export const WEIGHT_POLICY_V1 = {
  adultBase: 50,
  stake: { linked: 1.5, agencyMember: 1.2, none: 1.0 },
  /** [minimum domain act count, multiplier], checked highest-first. */
  competenceTiers: [
    [6, 1.2],
    [3, 1.1],
    [1, 1.05],
    [0, 1.0],
  ],
  nationalCompression: 0.35,
  clampMin: 1,
  clampMax: 100,
} as const;

/** Matter-type thresholds v1: quorum floor, quorum share of roll, pass rule. */
export const THRESHOLD_TABLE_V1: Record<
  MatterType,
  { minParticipants: number; quorumPctOfRoll: number; pass: PassRule }
> = {
  advisory: { minParticipants: 3, quorumPctOfRoll: 10, pass: "majority" },
  "binding-movement": { minParticipants: 3, quorumPctOfRoll: 20, pass: "majority" },
  constitutional: { minParticipants: 5, quorumPctOfRoll: 30, pass: "two-thirds" },
  treasury: { minParticipants: 3, quorumPctOfRoll: 20, pass: "majority" },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function competenceFor(domainActCount: number): number {
  for (const [minActs, multiplier] of WEIGHT_POLICY_V1.competenceTiers) {
    if (domainActCount >= minActs) return multiplier;
  }
  return 1.0;
}

export interface ComputeWeightInput {
  realm: Realm;
  /** National-scope matters compress weights toward equality. */
  scopeNational: boolean;
  /** Adult-reserved matters give youth voters base weight 1 (clause 30.3). */
  adultReserved: boolean;
  evidence: VoterEvidence;
}

/**
 * Compute one voter's weight factors for one matter.
 *
 * Party realm: one hero, one vote — partyEqual, weight 1, no multipliers.
 * Community realm: base is 50 for adults, the voter's age for youth (14-17),
 * or 1 for youth on an adult-reserved matter; stake and competence multiply;
 * the result rounds and clamps to [1, 100]. National-scope community matters
 * then compress toward 50 by the policy factor and clamp again.
 */
export function computeWeight(input: ComputeWeightInput): WeightFactors {
  if (input.realm === "party") {
    return {
      base: 1,
      stakeMultiplier: 1,
      competenceMultiplier: 1,
      compressed: false,
      partyEqual: true,
      weight: 1,
    };
  }

  const { evidence } = input;
  const policy = WEIGHT_POLICY_V1;
  const base =
    evidence.ageYears < 18
      ? input.adultReserved
        ? 1
        : evidence.ageYears
      : policy.adultBase;
  const linked = evidence.isLinkedRequester || evidence.isLinkedResponder;
  const stakeMultiplier = linked
    ? policy.stake.linked
    : evidence.isAgencyMember
      ? policy.stake.agencyMember
      : policy.stake.none;
  const competenceMultiplier = competenceFor(evidence.domainActCount);
  let weight = clamp(
    Math.round(base * stakeMultiplier * competenceMultiplier),
    policy.clampMin,
    policy.clampMax,
  );
  let compressed = false;
  if (input.scopeNational) {
    weight = clamp(
      Math.round(policy.adultBase + (weight - policy.adultBase) * policy.nationalCompression),
      policy.clampMin,
      policy.clampMax,
    );
    compressed = true;
  }
  return { base, stakeMultiplier, competenceMultiplier, compressed, partyEqual: false, weight };
}

/**
 * Required quorum for a matter type against a scope roll:
 * max(minParticipants, ceil(rollCount * quorumPctOfRoll / 100)).
 */
export function requiredQuorum(matterType: MatterType, rollCount: number): QuorumResult {
  const row = THRESHOLD_TABLE_V1[matterType];
  const pctCount = Math.ceil((rollCount * row.quorumPctOfRoll) / 100);
  return { participants: Math.max(row.minParticipants, pctCount), passRule: row.pass };
}
