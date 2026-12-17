/**
 * Works flow tests — run: `node --test src/*.test.ts`
 * Flow completeness and illegal-jump rejection (PLAN §5.3).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { canTransition, isActionable, nextStatuses, STATUS_FLOW } from "./transitions.ts";
import type { OpportunityStatus } from "./types.ts";

const ALL_STATUSES: OpportunityStatus[] = ["open", "claimed", "in_progress", "done", "closed"];

/** Breadth-first reachability over STATUS_FLOW from a start status. */
function reachableFrom(start: OpportunityStatus): Set<OpportunityStatus> {
  const seen = new Set<OpportunityStatus>([start]);
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.shift() as OpportunityStatus;
    for (const next of STATUS_FLOW[current]) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

test("works: every status reaches done or closed legally", () => {
  for (const status of ALL_STATUSES) {
    const reached = reachableFrom(status);
    assert.ok(
      reached.has("done") || reached.has("closed"),
      `${status} must reach done/closed, reached: ${[...reached].join(", ")}`,
    );
  }
  // And from the live states the full happy path is walkable to done.
  assert.ok(reachableFrom("open").has("done"));
  assert.ok(reachableFrom("claimed").has("done"));
  assert.ok(reachableFrom("in_progress").has("done"));
});

test("works: the happy path open -> claimed -> in_progress -> done -> closed is legal", () => {
  assert.equal(canTransition("open", "claimed"), true);
  assert.equal(canTransition("claimed", "in_progress"), true);
  assert.equal(canTransition("in_progress", "done"), true);
  assert.equal(canTransition("done", "closed"), true);
  // Release and withdraw paths.
  assert.equal(canTransition("claimed", "open"), true);
  assert.equal(canTransition("open", "closed"), true);
  assert.equal(canTransition("claimed", "closed"), true);
  assert.equal(canTransition("in_progress", "closed"), true);
});

test("works: illegal jumps are rejected", () => {
  const illegal: Array<[OpportunityStatus, OpportunityStatus]> = [
    ["done", "open"],
    ["closed", "open"],
    ["closed", "claimed"],
    ["closed", "done"],
    ["open", "done"],
    ["open", "in_progress"],
    ["claimed", "done"],
    ["in_progress", "open"],
    ["in_progress", "claimed"],
    ["done", "in_progress"],
  ];
  for (const [from, to] of illegal) {
    assert.equal(canTransition(from, to), false, `${from} -> ${to} must be rejected`);
  }
  // Same-status is never a transition.
  for (const status of ALL_STATUSES) {
    assert.equal(canTransition(status, status), false, `${status} -> ${status}`);
  }
});

test("works: nextStatuses agrees with STATUS_FLOW and returns a copy", () => {
  for (const status of ALL_STATUSES) {
    assert.deepEqual(nextStatuses(status), [...STATUS_FLOW[status]]);
  }
  const copy = nextStatuses("open");
  copy.push("done");
  assert.deepEqual(STATUS_FLOW.open, ["claimed", "closed"]);
});

test("works: isActionable is exactly open / claimed / in_progress", () => {
  assert.equal(isActionable("open"), true);
  assert.equal(isActionable("claimed"), true);
  assert.equal(isActionable("in_progress"), true);
  assert.equal(isActionable("done"), false);
  assert.equal(isActionable("closed"), false);
});
