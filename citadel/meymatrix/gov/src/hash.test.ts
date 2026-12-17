/**
 * Gov hash-chain tests — run: `node --test src/*.test.ts`
 * Canonical determinism and tamper detection (PLAN §8.10).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildArchivalSnapshot,
  canonicalStringify,
  sha256Hex,
  verifyChain,
} from "./hash.ts";
import type { ArchivalSnapshotInput } from "./types.ts";

function snapshotInput(overrides: Partial<ArchivalSnapshotInput> = {}): ArchivalSnapshotInput {
  return {
    matterId: "matter-1",
    title: "Repair the borehole",
    matterType: "advisory",
    authorityBasis: "community-voice",
    realm: "community",
    scopeLabel: "Bellville",
    closedAtISO: "2026-12-17T10:00:00.000Z",
    policy: "WEIGHT_POLICY_V1",
    votes: [
      { heroId: "a", choice: "for", effectiveWeight: 50, via: "self", path: ["a"] },
      { heroId: "b", choice: "against", effectiveWeight: 30, via: "self", path: ["b"] },
    ],
    resolved: {
      forWeight: 50,
      againstWeight: 30,
      abstainWeight: 0,
      participants: 2,
      turnoutWeight: 80,
    },
    quorumMet: true,
    outcome: "passed",
    ...overrides,
  };
}

test("hash: canonicalStringify sorts keys recursively and keeps array order", () => {
  assert.equal(
    canonicalStringify({ b: 1, a: { d: 2, c: [3, { z: 1, y: 2 }] } }),
    '{"a":{"c":[3,{"y":2,"z":1}],"d":2},"b":1}',
  );
  assert.equal(canonicalStringify([{ b: 1, a: 2 }, null]), '[{"a":2,"b":1},null]');
});

test("hash: sha256Hex is deterministic lowercase hex", async () => {
  const h1 = await sha256Hex("meymatrix-gov");
  const h2 = await sha256Hex("meymatrix-gov");
  assert.equal(h1, h2);
  assert.match(h1, /^[0-9a-f]{64}$/);
  // Known vector: SHA-256("").
  assert.equal(
    await sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  );
});

test("hash: building the same snapshot twice yields the same hash", async () => {
  const one = await buildArchivalSnapshot(snapshotInput(), null);
  const two = await buildArchivalSnapshot(snapshotInput(), null);
  assert.equal(one.hash, two.hash);
  assert.equal(one.prevHash, null);
  assert.match(one.hash, /^[0-9a-f]{64}$/);
});

test("hash: a properly linked chain verifies end to end", async () => {
  const first = await buildArchivalSnapshot(snapshotInput(), null);
  const second = await buildArchivalSnapshot(
    snapshotInput({ matterId: "matter-2", title: "Second decision" }),
    first.hash,
  );
  const third = await buildArchivalSnapshot(
    snapshotInput({ matterId: "matter-3", title: "Third decision" }),
    second.hash,
  );
  assert.deepEqual(await verifyChain([first, second, third]), { ok: true, firstBadIndex: -1 });
  assert.deepEqual(await verifyChain([]), { ok: true, firstBadIndex: -1 });
});

test("hash: tampering with a snapshot body is detected at its index", async () => {
  const first = await buildArchivalSnapshot(snapshotInput(), null);
  const second = await buildArchivalSnapshot(
    snapshotInput({ matterId: "matter-2" }),
    first.hash,
  );
  const tampered = { ...second, title: "Quietly rewritten" };
  const result = await verifyChain([first, tampered]);
  assert.equal(result.ok, false);
  assert.equal(result.firstBadIndex, 1);
});

test("hash: a broken prevHash link is detected even with a consistent hash", async () => {
  const first = await buildArchivalSnapshot(snapshotInput(), null);
  const unlinked = await buildArchivalSnapshot(
    snapshotInput({ matterId: "matter-2" }),
    "0".repeat(64),
  );
  const result = await verifyChain([first, unlinked]);
  assert.equal(result.ok, false);
  assert.equal(result.firstBadIndex, 1);
});
