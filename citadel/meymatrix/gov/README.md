# @meymatrix/gov

The MeyMatrix liquid-democracy engine: pure TypeScript, zero React, zero data access.

- `types.ts` — Realm, MatterType, AuthorityBasis, Choice, VoterEvidence,
  WeightFactors, ResolvedVote, TallyResult, QuorumResult, ArchivalSnapshot.
- `policy.ts` — `WEIGHT_POLICY_V1` (clause-30 1-100 weighting) and
  `THRESHOLD_TABLE_V1`; `computeWeight` and `requiredQuorum`. Tunables are
  named, versioned constants — a change is a version bump, never a silent edit.
- `delegate.ts` — `resolveVotes`: transitive chains, direct-vote override,
  dangling weight unused, cycle members unused (a direct voter inside a
  cycle carries only their own weight; cycle-internal edges are ignored).
- `tally.ts` — `evaluateTally`: quorum plus majority / two-thirds outcomes.
- `proxy.ts` — `decideProxyVote`: first matching topic wins; no match means
  abstain with a plain-language rationale. The proxy never guesses.
- `hash.ts` — canonical JSON, SHA-256, `buildArchivalSnapshot`, `verifyChain`.

Tests: `node --test src/*.test.ts` (weight math, delegation chains/cycles,
tally thresholds, proxy rationale, hash-chain tamper detection).
Typecheck: `tsc --noEmit`.
