/**
 * Gov delegation tests — run: `node --test src/*.test.ts`
 * Chains, override, dangling weight, and cycle rules (PLAN §5.1, clause 32.3).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveVotes } from "./delegate.ts";

test("delegation: direct voters resolve to themselves", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20 },
    directVotes: { a: "for", b: "against" },
    edges: [],
  });
  assert.equal(r.unusedWeight, 0);
  assert.deepEqual(r.unusedHeroIds, []);
  assert.deepEqual(r.resolved, [
    { heroId: "a", choice: "for", effectiveWeight: 10, via: "self", path: ["a"] },
    { heroId: "b", choice: "against", effectiveWeight: 20, via: "self", path: ["b"] },
  ]);
});

test("delegation: chain A->B->C lands every weight on C's choice, with paths", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20, c: 30 },
    directVotes: { c: "for" },
    edges: [
      { from: "a", to: "b" },
      { from: "b", to: "c" },
    ],
  });
  assert.equal(r.unusedWeight, 0);
  const byHero = new Map(r.resolved.map((v) => [v.heroId, v]));
  assert.deepEqual(byHero.get("a"), {
    heroId: "a",
    choice: "for",
    effectiveWeight: 10,
    via: "delegate",
    path: ["a", "b", "c"],
  });
  assert.deepEqual(byHero.get("b"), {
    heroId: "b",
    choice: "for",
    effectiveWeight: 20,
    via: "delegate",
    path: ["b", "c"],
  });
  assert.deepEqual(byHero.get("c"), {
    heroId: "c",
    choice: "for",
    effectiveWeight: 30,
    via: "self",
    path: ["c"],
  });
  // C's bloc carries all 60 of weight (trust is the transfer, never multiplied).
  assert.equal(r.resolved.reduce((sum, v) => sum + v.effectiveWeight, 0), 60);
});

test("delegation: a direct vote overrides the voter's outgoing edge", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20 },
    directVotes: { a: "against", b: "for" },
    edges: [{ from: "a", to: "b" }],
  });
  const a = r.resolved.find((v) => v.heroId === "a");
  assert.equal(a?.choice, "against");
  assert.equal(a?.via, "self");
  assert.deepEqual(a?.path, ["a"]);
});

test("delegation: a chain ending at a non-voter is unused, ultimate listed", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20 },
    directVotes: {},
    edges: [{ from: "a", to: "b" }],
  });
  assert.deepEqual(r.resolved, []);
  assert.equal(r.unusedWeight, 30);
  assert.deepEqual(r.unusedHeroIds, ["b"]);
});

test("delegation: a lone non-voter with no edge is unused as its own ultimate", () => {
  const r = resolveVotes({ weights: { a: 10 }, directVotes: {}, edges: [] });
  assert.equal(r.unusedWeight, 10);
  assert.deepEqual(r.unusedHeroIds, ["a"]);
});

test("delegation: cycle members without direct votes are unused", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20 },
    directVotes: {},
    edges: [
      { from: "a", to: "b" },
      { from: "b", to: "a" },
    ],
  });
  assert.deepEqual(r.resolved, []);
  assert.equal(r.unusedWeight, 30);
  assert.deepEqual(r.unusedHeroIds, ["a", "b"]);
});

test("delegation: a direct voter inside a cycle carries only their own weight", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20 },
    directVotes: { b: "for" },
    edges: [
      { from: "a", to: "b" },
      { from: "b", to: "a" },
    ],
  });
  // Edges inside the cycle are ignored: B's row is its own 20 only, and
  // A's weight is unused (A is the non-direct cycle member).
  assert.deepEqual(r.resolved, [
    { heroId: "b", choice: "for", effectiveWeight: 20, via: "self", path: ["b"] },
  ]);
  assert.equal(r.unusedWeight, 10);
  assert.deepEqual(r.unusedHeroIds, ["a"]);
});

test("delegation: a self-loop without a direct vote is an unused cycle", () => {
  const r = resolveVotes({
    weights: { a: 10 },
    directVotes: {},
    edges: [{ from: "a", to: "a" }],
  });
  assert.deepEqual(r.resolved, []);
  assert.equal(r.unusedWeight, 10);
  assert.deepEqual(r.unusedHeroIds, ["a"]);
});

test("delegation: an outside voter delegating into a cycle direct voter still flows", () => {
  const r = resolveVotes({
    weights: { x: 5, a: 10, b: 20 },
    directVotes: { b: "against" },
    edges: [
      { from: "x", to: "b" },
      { from: "a", to: "b" },
      { from: "b", to: "a" },
    ],
  });
  const x = r.resolved.find((v) => v.heroId === "x");
  assert.equal(x?.choice, "against");
  assert.equal(x?.via, "delegate");
  assert.deepEqual(x?.path, ["x", "b"]);
  assert.equal(r.unusedWeight, 10); // A's cycle-internal weight only
  assert.deepEqual(r.unusedHeroIds, ["a"]);
});

test("delegation: an intermediate who also voted directly stops the chain there", () => {
  const r = resolveVotes({
    weights: { a: 10, b: 20, c: 30 },
    directVotes: { b: "against", c: "for" },
    edges: [
      { from: "a", to: "b" },
      { from: "b", to: "c" },
    ],
  });
  const a = r.resolved.find((v) => v.heroId === "a");
  assert.equal(a?.choice, "against"); // lands on B, never reaches C
  assert.deepEqual(a?.path, ["a", "b"]);
  const b = r.resolved.find((v) => v.heroId === "b");
  assert.equal(b?.via, "self");
});
