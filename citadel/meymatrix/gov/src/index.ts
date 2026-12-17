/**
 * @meymatrix/gov — the MeyMatrix liquid-democracy engine.
 * Weighted voting, delegation resolution, tally thresholds, AI-proxy
 * decisions, and hash-chained archival snapshots. Pure TypeScript.
 */
export type {
  ArchivalSnapshot,
  ArchivalSnapshotInput,
  AuthorityBasis,
  Choice,
  DelegationEdge,
  MatterType,
  PassRule,
  QuorumResult,
  Realm,
  ResolvedVote,
  TallyOutcome,
  TallyResult,
  TallyTotals,
  VoterEvidence,
  WeightFactors,
} from "./types.ts";
export {
  computeWeight,
  requiredQuorum,
  THRESHOLD_TABLE_V1,
  WEIGHT_POLICY_V1,
  type ComputeWeightInput,
} from "./policy.ts";
export {
  resolveVotes,
  type ResolveVotesInput,
  type ResolveVotesResult,
} from "./delegate.ts";
export { evaluateTally, type EvaluateTallyInput } from "./tally.ts";
export { decideProxyVote, type ProxyDecision, type ProxyVoteInput } from "./proxy.ts";
export {
  buildArchivalSnapshot,
  canonicalStringify,
  sha256Hex,
  verifyChain,
} from "./hash.ts";
