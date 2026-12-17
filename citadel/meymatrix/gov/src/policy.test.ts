/**
 * Gov weight/quorum tests — run: `node --test src/*.test.ts`
 * Encodes WEIGHT_POLICY_V1 / THRESHOLD_TABLE_V1 (PLAN §8.1-8.2).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeWeight, requiredQuorum } from "./policy.ts";
import type { VoterEvidence } from "./types.ts";

function evidence(overrides: Partial<VoterEvidence> = {}): VoterEvidence {
  return {
    heroId: "hero-1",
    ageYears: 30,
    isAgencyMember: false,
    isLinkedRequester: false,
    isLinkedResponder: false,
    domainActCount: 0,
    ...overrides,
  };
}

const community = { realm: "community" as const, scopeNational: false, adultReserved: false };

test("weight: adult base is 50 with no stake or competence", () => {
  const f = computeWeight({ ...community, evidence: evidence() });
  assert.equal(f.base, 50);
  assert.equal(f.stakeMultiplier, 1);
  assert.equal(f.competenceMultiplier, 1);
  assert.equal(f.weight, 50);
  assert.equal(f.partyEqual, false);
  assert.equal(f.compressed, false);
});

test("weight: youth base is age; adult-reserved youth base is 1", () => {
  const youth = computeWeight({ ...community, evidence: evidence({ ageYears: 16 }) });
  assert.equal(youth.base, 16);
  assert.equal(youth.weight, 16);

  const reserved = computeWeight({
    ...community,
    adultReserved: true,
    evidence: evidence({ ageYears: 16 }),
  });
  assert.equal(reserved.base, 1);
  assert.equal(reserved.weight, 1);
});

test("weight: stake tiers — linked 1.5, agency member 1.2, none 1.0", () => {
  const requester = computeWeight({ ...community, evidence: evidence({ isLinkedRequester: true }) });
  assert.equal(requester.stakeMultiplier, 1.5);
  assert.equal(requester.weight, 75);

  const responder = computeWeight({ ...community, evidence: evidence({ isLinkedResponder: true }) });
  assert.equal(responder.weight, 75);

  const agency = computeWeight({ ...community, evidence: evidence({ isAgencyMember: true }) });
  assert.equal(agency.stakeMultiplier, 1.2);
  assert.equal(agency.weight, 60);

  // Linked wins over agency membership when both hold.
  const both = computeWeight({
    ...community,
    evidence: evidence({ isLinkedRequester: true, isAgencyMember: true }),
  });
  assert.equal(both.stakeMultiplier, 1.5);
});

test("weight: competence tiers at their boundaries", () => {
  const cases: Array<[number, number, number]> = [
    [0, 1.0, 50],
    [1, 1.05, 53],
    [2, 1.05, 53],
    [3, 1.1, 55],
    [5, 1.1, 55],
    [6, 1.2, 60],
    [25, 1.2, 60],
  ];
  for (const [acts, multiplier, weight] of cases) {
    const f = computeWeight({ ...community, evidence: evidence({ domainActCount: acts }) });
    assert.equal(f.competenceMultiplier, multiplier, `acts=${acts}`);
    assert.equal(f.weight, weight, `acts=${acts}`);
  }
});

test("weight: combined factors and the clamp floor", () => {
  const hot = computeWeight({
    ...community,
    evidence: evidence({ isLinkedResponder: true, domainActCount: 9 }),
  });
  assert.equal(hot.weight, 90); // 50 * 1.5 * 1.2 — the community ceiling under v1

  const zeroBase = computeWeight({ ...community, evidence: evidence({ ageYears: 0 }) });
  assert.equal(zeroBase.base, 0);
  assert.equal(zeroBase.weight, 1); // clamped to clampMin
});

test("weight: national-scope compression pulls toward 50", () => {
  const plain = computeWeight({
    realm: "community",
    scopeNational: true,
    adultReserved: false,
    evidence: evidence(),
  });
  assert.equal(plain.weight, 50);
  assert.equal(plain.compressed, true);

  const linked = computeWeight({
    realm: "community",
    scopeNational: true,
    adultReserved: false,
    evidence: evidence({ isLinkedRequester: true }),
  });
  assert.equal(linked.weight, 59); // round(50 + (75 - 50) * 0.35) = round(58.75)

  const youth = computeWeight({
    realm: "community",
    scopeNational: true,
    adultReserved: false,
    evidence: evidence({ ageYears: 16 }),
  });
  assert.equal(youth.weight, 38); // round(50 + (16 - 50) * 0.35) = round(38.1)
});

test("weight: party realm is equal — weight 1 regardless of evidence", () => {
  const f = computeWeight({
    realm: "party",
    scopeNational: true,
    adultReserved: false,
    evidence: evidence({ isLinkedRequester: true, domainActCount: 40 }),
  });
  assert.equal(f.partyEqual, true);
  assert.equal(f.weight, 1);
  assert.equal(f.compressed, false);
});

test("quorum: percentage of roll vs the minimum-participants floor", () => {
  assert.deepEqual(requiredQuorum("advisory", 1000), { participants: 100, passRule: "majority" });
  assert.deepEqual(requiredQuorum("advisory", 10), { participants: 3, passRule: "majority" });
  assert.deepEqual(requiredQuorum("binding-movement", 100), {
    participants: 20,
    passRule: "majority",
  });
  assert.deepEqual(requiredQuorum("treasury", 100), { participants: 20, passRule: "majority" });
  assert.deepEqual(requiredQuorum("constitutional", 100), {
    participants: 30,
    passRule: "two-thirds",
  });
  assert.deepEqual(requiredQuorum("constitutional", 0), {
    participants: 5,
    passRule: "two-thirds",
  });
  // Ceil: 11% of 50 would be 5.5 — advisory 10% of 50 = 5 exactly; 15 roll -> ceil(1.5) = 2 < min 3.
  assert.equal(requiredQuorum("advisory", 15).participants, 3);
  assert.equal(requiredQuorum("advisory", 41).participants, 5); // ceil(4.1)
});
