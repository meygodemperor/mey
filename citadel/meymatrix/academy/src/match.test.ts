/**
 * Academy matching tests — run: `node --test src/*.test.ts`
 * Surface match, tag ranking, limits, dossier clause union (PLAN §5.4).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { assembleDossier, matchGuides } from "./match.ts";
import type { Guide } from "./types.ts";

function guide(overrides: Partial<Guide> & { id: string }): Guide {
  return {
    title: `Guide ${overrides.id}`,
    summary: "Summary",
    minutes: 3,
    kind: "guide",
    body: [{ type: "p", text: "Body" }],
    surfaces: ["council/vote"],
    tags: [],
    version: 1,
    ...overrides,
  };
}

const GUIDES: Guide[] = [
  guide({ id: "a", tags: ["money"], clauseRefs: [30, 4] }),
  guide({ id: "b", tags: ["money", "vote"], clauseRefs: [4, 7] }),
  guide({ id: "c", tags: [] }),
  guide({ id: "other-surface", surfaces: ["call"], tags: ["money", "vote"] }),
  guide({ id: "no-surface", surfaces: [], tags: ["money", "vote"] }),
];

test("academy: only guides on the context surface match", () => {
  const matched = matchGuides(GUIDES, { surface: "council/vote" }, 10);
  assert.deepEqual(
    matched.map((g) => g.id),
    ["a", "b", "c"],
  );
  assert.deepEqual(matchGuides(GUIDES, { surface: "nowhere" }, 10), []);
});

test("academy: tag overlap ranks guides, ties keep original order", () => {
  const matched = matchGuides(GUIDES, {
    surface: "council/vote",
    tags: ["money", "vote"],
  });
  // b overlaps both tags, a overlaps one, c overlaps none.
  assert.deepEqual(
    matched.map((g) => g.id),
    ["b", "a", "c"],
  );

  const tied = matchGuides(
    [guide({ id: "first", tags: ["x"] }), guide({ id: "second", tags: ["x"] })],
    { surface: "council/vote", tags: ["x"] },
  );
  assert.deepEqual(
    tied.map((g) => g.id),
    ["first", "second"],
  );
});

test("academy: limit caps the result (default 3)", () => {
  const ctx = { surface: "council/vote", tags: ["money", "vote"] };
  assert.deepEqual(
    matchGuides(GUIDES, ctx).map((g) => g.id),
    ["b", "a", "c"], // default limit 3 — all three surface matches
  );
  assert.deepEqual(
    matchGuides(GUIDES, ctx, 1).map((g) => g.id),
    ["b"],
  );
  assert.deepEqual(matchGuides(GUIDES, ctx, 0), []);
});

test("academy: guides with empty surfaces never match, however strong the tags", () => {
  const matched = matchGuides(GUIDES, {
    surface: "council/vote",
    tags: ["money", "vote"],
  }, 10);
  assert.ok(!matched.some((g) => g.id === "no-surface"));
  assert.ok(!matched.some((g) => g.id === "other-surface"));
});

test("academy: dossier carries matched ids and the deduped, sorted clause union", () => {
  const dossier = assembleDossier({
    title: "Treasury question",
    summary: "Where the money goes",
    affected: "Bellville agency",
    guides: GUIDES,
    context: { surface: "council/vote", tags: ["money"] },
    limit: 2,
  });
  // Both a and b match one tag; original order breaks the tie.
  assert.deepEqual(dossier.guideIds, ["a", "b"]);
  assert.deepEqual(dossier.clauseRefs, [4, 7, 30]); // 4 deduped, sorted ascending
  assert.deepEqual(
    dossier.explainer.map((g) => g.id),
    ["a", "b"],
  );
  assert.equal(dossier.affected, "Bellville agency");
  assert.equal(dossier.title, "Treasury question");
});

test("academy: dossier over guides without clauses yields an empty union", () => {
  const dossier = assembleDossier({
    title: "Plain question",
    summary: "No clauses here",
    guides: [guide({ id: "bare" })],
    context: { surface: "council/vote" },
  });
  assert.deepEqual(dossier.guideIds, ["bare"]);
  assert.deepEqual(dossier.clauseRefs, []);
});
