/**
 * Gov tally tests — run: `node --test src/*.test.ts`
 * Thresholds, quorum, and the two-thirds boundary (PLAN §8.2).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateTally } from "./tally.ts";
import type { Choice, ResolvedVote } from "./types.ts";

function vote(heroId: string, choice: Choice, effectiveWeight: number): ResolvedVote {
  return { heroId, choice, effectiveWeight, via: "self", path: [heroId] };
}

test("tally: majority passes when for-weight exceeds against-weight", () => {
  const t = evaluateTally({
    matterType: "advisory",
    rollCount: 10, // quorum max(3, 1) = 3 participants
    resolved: [vote("a", "for", 30), vote("b", "for", 30), vote("c", "against", 40)],
  });
  assert.equal(t.forWeight, 60);
  assert.equal(t.againstWeight, 40);
  assert.equal(t.abstainWeight, 0);
  assert.equal(t.participants, 3);
  assert.equal(t.turnoutWeight, 100);
  assert.equal(t.quorumMet, true);
  assert.equal(t.outcome, "passed");
});

test("tally: a tied majority fails; abstentions leave the denominator", () => {
  const t = evaluateTally({
    matterType: "advisory",
    rollCount: 10,
    resolved: [
      vote("a", "for", 50),
      vote("b", "against", 50),
      vote("c", "abstain", 99),
    ],
  });
  assert.equal(t.abstainWeight, 99);
  assert.equal(t.turnoutWeight, 199);
  assert.equal(t.outcome, "failed");
});

test("tally: below quorum the outcome is no-quorum however the votes fell", () => {
  const t = evaluateTally({
    matterType: "advisory",
    rollCount: 10,
    resolved: [vote("a", "for", 30), vote("b", "for", 30)],
  });
  assert.equal(t.participants, 2);
  assert.equal(t.quorumMet, false);
  assert.equal(t.outcome, "no-quorum");
});

test("tally: two-thirds boundary — exactly 2/3 of cast weight passes", () => {
  const t = evaluateTally({
    matterType: "constitutional",
    rollCount: 10, // quorum max(5, 3) = 5 participants
    resolved: [
      vote("a", "for", 20),
      vote("b", "for", 20),
      vote("c", "against", 20),
      vote("d", "abstain", 5),
      vote("e", "abstain", 5),
    ],
  });
  assert.equal(t.quorumMet, true);
  assert.equal(t.outcome, "passed"); // 40*3 >= (40+20)*2 exactly
});

test("tally: just below two-thirds fails", () => {
  const t = evaluateTally({
    matterType: "constitutional",
    rollCount: 10,
    resolved: [
      vote("a", "for", 39),
      vote("b", "against", 21),
      vote("c", "abstain", 1),
      vote("d", "abstain", 1),
      vote("e", "abstain", 1),
    ],
  });
  assert.equal(t.outcome, "failed"); // 39*3 = 117 < 60*2 = 120
});

test("tally: an all-abstain two-thirds tally fails (no cast votes)", () => {
  const t = evaluateTally({
    matterType: "constitutional",
    rollCount: 10,
    resolved: [
      vote("a", "abstain", 10),
      vote("b", "abstain", 10),
      vote("c", "abstain", 10),
      vote("d", "abstain", 10),
      vote("e", "abstain", 10),
    ],
  });
  assert.equal(t.quorumMet, true);
  assert.equal(t.outcome, "failed");
});

test("tally: empty resolved set is no-quorum with zeroed totals", () => {
  const t = evaluateTally({ matterType: "advisory", rollCount: 0, resolved: [] });
  assert.deepEqual(t, {
    forWeight: 0,
    againstWeight: 0,
    abstainWeight: 0,
    participants: 0,
    turnoutWeight: 0,
    quorumMet: false,
    outcome: "no-quorum",
  });
});
