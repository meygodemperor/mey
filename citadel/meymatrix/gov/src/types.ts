/**
 * @meymatrix/gov types — the liquid-democracy engine's shared shapes.
 * Pure data contracts only; behaviour lives in policy/delegate/tally/proxy/hash.
 */

/** Which realm a matter sits in: movement-internal (party) or open community. */
export type Realm = "party" | "community";

/** What kind of decision a matter carries (see THRESHOLD_TABLE_V1). */
export type MatterType = "advisory" | "binding-movement" | "constitutional" | "treasury";

/** What the matter's outcome binds — travels into the archive (PLAN §8.11). */
export type AuthorityBasis = "movement-binding" | "community-voice" | "open-position";

/** A single cast choice. */
export type Choice = "for" | "against" | "abstain";

/** Pass rule for a matter type. */
export type PassRule = "majority" | "two-thirds";

/** Final tally outcome. */
export type TallyOutcome = "passed" | "failed" | "no-quorum";

/**
 * Platform-verified evidence about one voter on one matter (PLAN §8.4).
 * Only verified inputs — no self-declared proximity.
 */
export interface VoterEvidence {
  heroId: string;
  ageYears: number;
  /** Member of the Agency in the matter's scope. */
  isAgencyMember: boolean;
  /** Requester of the opportunity linked to the matter. */
  isLinkedRequester: boolean;
  /** Responder on the opportunity linked to the matter. */
  isLinkedResponder: boolean;
  /** Verified acts in the matter's topic tags (competence factor). */
  domainActCount: number;
}

/** The full, inspectable breakdown behind one voter's effective weight. */
export interface WeightFactors {
  base: number;
  stakeMultiplier: number;
  competenceMultiplier: number;
  /** True when national-scope compression was applied toward 50. */
  compressed: boolean;
  /** True for party-realm matters (one hero, one vote — weight is 1). */
  partyEqual: boolean;
  /** Final clamped weight (community realm: 1-100; party realm: 1). */
  weight: number;
}

/** One delegation edge: `from` lends their weight to `to`. */
export interface DelegationEdge {
  from: string;
  to: string;
}

/**
 * One resolved per-source vote row: the source voter's own weight, landed on
 * the ultimate direct voter's choice. `via` is "self" when the source voted
 * directly, "delegate" when their weight travelled a delegation chain.
 * `path` is the chain from the source to the ultimate voter, inclusive.
 */
export interface ResolvedVote {
  heroId: string;
  choice: Choice;
  effectiveWeight: number;
  via: "self" | "delegate";
  path: string[];
}

/** Aggregate weights over a set of resolved votes. */
export interface TallyTotals {
  forWeight: number;
  againstWeight: number;
  abstainWeight: number;
  participants: number;
  turnoutWeight: number;
}

/** Quorum verdict plus the full tally (see evaluateTally). */
export interface TallyResult extends TallyTotals {
  quorumMet: boolean;
  outcome: TallyOutcome;
}

/** Minimum distinct participants and pass rule for a matter type. */
export interface QuorumResult {
  participants: number;
  passRule: PassRule;
}

/**
 * The canonical, hash-chained archive record for one closed matter
 * (PLAN §8.10). `hash` covers the canonical snapshot minus the hash field;
 * `prevHash` links the previous decision in the same scope chain.
 */
export interface ArchivalSnapshot {
  matterId: string;
  title: string;
  matterType: MatterType;
  authorityBasis: AuthorityBasis;
  realm: Realm;
  scopeLabel: string;
  closedAtISO: string;
  /** Policy version stamp, e.g. "WEIGHT_POLICY_V1". */
  policy: string;
  votes: ResolvedVote[];
  resolved: TallyTotals;
  quorumMet: boolean;
  outcome: TallyOutcome;
  prevHash: string | null;
  hash: string;
}

/** Snapshot input before chaining: everything except `prevHash` and `hash`. */
export type ArchivalSnapshotInput = Omit<ArchivalSnapshot, "hash" | "prevHash">;
