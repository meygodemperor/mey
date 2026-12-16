/**
 * Quest engine tests (Gate 1) — run: `node --test src/lib/quest-engine.test.ts`
 * The pure modules strip types natively under Node ≥22; the fixtures encode
 * the locked Microtranscendents semantics: win ratchets the bar to the raw
 * score, failing/blank days count it down one per day, and the +1 buff
 * (while-holds) retracts the moment the win stops holding.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseQuestScript } from "./quest-script.ts";
import {
  evaluateQuestScripts,
  type MeyEngineAction,
  type MeyEngineAward,
  type MeyEngineQuest,
  type MeyEngineSnapshot,
} from "./quest-engine.ts";
import {
  applyManifestNodeState,
  instantiateManifestationData,
  manifestNodeState,
} from "./manifest-recipes.ts";

const EYES = [
  "wheel", "fire", "air", "earth", "water", "cross",
  "sky", "sun", "lightning", "abyss", "shadow", "tree",
];

function boardFor(day: string, dones: number) {
  return EYES.slice(0, dones).map((element) => ({ element, day, status: "done" as const }));
}

const MICRO_SCRIPT = [
  "on transcend.changed",
  "when score.todayRaw > threshold",
  "do award 1 while-holds",
].join("\n");

const GIFT_SCRIPT = [
  "on manifestation.completed",
  'when event.recipeId = "christmas-gift"',
  "do complete-part event.manifestationId",
].join("\n");

function microQuest(overrides: Partial<MeyEngineQuest> = {}): MeyEngineQuest {
  return {
    id: "seed-microtranscendents",
    multi: false,
    status: "active",
    done: false,
    primaryEye: "sky",
    bonusMarks: [],
    parts: [],
    script: MICRO_SCRIPT,
    ...overrides,
  };
}

/** Fold emitted actions back into a snapshot (state + awards) the way the server would. */
function applyActions(snapshot: MeyEngineSnapshot, actions: MeyEngineAction[]): MeyEngineSnapshot {
  const quests = snapshot.quests.map((q) => ({ ...q }));
  let awards: MeyEngineAward[] = [...snapshot.awards];
  for (const action of actions) {
    if (action.kind === "set-script-state") {
      const quest = quests.find((q) => q.id === action.questId);
      if (quest) quest.scriptState = { ...action.state };
    } else if (action.kind === "award") {
      awards = [...awards.filter((a) => a.id !== action.awardId), {
        id: action.awardId, questId: action.questId, partId: null, day: action.day, points: action.points,
      }];
    } else if (action.kind === "retract-award") {
      awards = awards.filter((a) => a.id !== action.awardId);
    }
  }
  return { ...snapshot, quests, awards };
}

test("parser: valid scripts parse, junk produces line-numbered errors", () => {
  const good = parseQuestScript(`# quest-script v1\n${MICRO_SCRIPT}`);
  assert.equal(good.ok, true);
  assert.equal(good.rules.length, 1);
  assert.equal(good.rules[0].actions[0].name, "award");

  const bad = parseQuestScript(["on bogus.event", "do explode now", "when score.nope > 3"].join("\n"));
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 2);
  assert.equal(bad.errors[0].line, 1);

  const future = parseQuestScript("# quest-script v9\non transcend.changed\ndo award 1 once");
  assert.equal(future.ok, false);
  assert.match(future.errors[0].message, /version 9/);
});

test("microtranscendents: 10 → 11 wins, bar becomes 11, failing days count down", () => {
  // Day 1 (2026-12-14): raw score 10 — the bar today's quest starts from.
  let snapshot: MeyEngineSnapshot = {
    day: "2026-12-15",
    quests: [microQuest()],
    awards: [],
    board: [...boardFor("2026-12-14", 10), ...boardFor("2026-12-15", 11)],
    manifestations: [],
  };

  // Day 2: 11 > 10 wins — buff awards; threshold seeds from yesterday.
  let actions = evaluateQuestScripts(snapshot);
  const seedState = actions.find((a) => a.kind === "set-script-state");
  assert.equal(seedState?.kind, "set-script-state");
  if (seedState?.kind === "set-script-state") {
    assert.equal(seedState.state.threshold, 10);
    assert.equal(seedState.state.closedThroughDay, "2026-12-14");
  }
  assert.ok(actions.some((a) => a.kind === "award" && a.awardId.endsWith(":script:2026-12-15")));
  snapshot = applyActions(snapshot, actions);
  snapshot = { ...snapshot, day: "2026-12-15" };

  // Day 3: only 11 again — not > 11, no buff. Day close rolls the bar to 11.
  snapshot = {
    ...snapshot,
    day: "2026-12-16",
    board: [...snapshot.board, ...boardFor("2026-12-16", 11)],
  };
  actions = evaluateQuestScripts(snapshot);
  const roll1 = actions.find((a) => a.kind === "set-script-state");
  if (roll1?.kind === "set-script-state") assert.equal(roll1.state.threshold, 11);
  assert.ok(!actions.some((a) => a.kind === "award"));
  snapshot = applyActions(snapshot, actions);

  // Day 4: bar is 11; 10 done does not beat it. Day 3 closes at 11 > 11 = false → bar 10.
  snapshot = {
    ...snapshot,
    day: "2026-12-17",
    board: [...snapshot.board, ...boardFor("2026-12-17", 10)],
  };
  actions = evaluateQuestScripts(snapshot);
  const roll2 = actions.find((a) => a.kind === "set-script-state");
  if (roll2?.kind === "set-script-state") assert.equal(roll2.state.threshold, 10);
  snapshot = applyActions(snapshot, actions);

  // Day 5: blank day — closes day 4 (10 > 10 false) → bar counts down to 9.
  snapshot = { ...snapshot, day: "2026-12-18" };
  actions = evaluateQuestScripts(snapshot);
  const roll3 = actions.find((a) => a.kind === "set-script-state");
  if (roll3?.kind === "set-script-state") assert.equal(roll3.state.threshold, 9);
});

test("microtranscendents: unmarking eyes retracts the standing buff", () => {
  const snapshot: MeyEngineSnapshot = {
    day: "2026-12-15",
    quests: [microQuest({
      scriptState: { threshold: 10, closedThroughDay: "2026-12-14" },
    })],
    awards: [{
      id: "seed-microtranscendents:script:2026-12-15",
      questId: "seed-microtranscendents", partId: null, day: "2026-12-15", points: 1,
    }],
    // Only 9 done today after an unmark — raw no longer beats the bar.
    board: [...boardFor("2026-12-14", 10), ...boardFor("2026-12-15", 9)],
    manifestations: [],
  };
  const actions = evaluateQuestScripts(snapshot);
  assert.ok(actions.some((a) => a.kind === "retract-award"));
});

test("microtranscendents: the buff never feeds its own condition (raw excludes it)", () => {
  const snapshot: MeyEngineSnapshot = {
    day: "2026-12-15",
    quests: [microQuest({
      scriptState: { threshold: 10, closedThroughDay: "2026-12-14" },
    })],
    awards: [{
      id: "seed-microtranscendents:script:2026-12-15",
      questId: "seed-microtranscendents", partId: null, day: "2026-12-15", points: 1,
    }],
    // 11 raw dones + the banked +1 = 12 all-in, but the win test is raw 11 > 10 — holds.
    board: [...boardFor("2026-12-14", 10), ...boardFor("2026-12-15", 11)],
    manifestations: [],
  };
  const actions = evaluateQuestScripts(snapshot);
  assert.ok(!actions.some((a) => a.kind === "retract-award"));
  assert.ok(!actions.some((a) => a.kind === "award")); // already banked — idempotent
});

test("christmas gifts: root completion completes the bound part; untick reopens it", () => {
  const quest: MeyEngineQuest = {
    id: "seed-christmas-gifts",
    multi: true,
    status: "active",
    done: false,
    primaryEye: "earth",
    bonusMarks: [],
    parts: [
      { id: "p-corrie", name: "Corrie", done: false, bonusMarks: [{ element: "earth", points: 1 }], manifestationId: "mf-corrie" },
      { id: "p-christa", name: "Christa", done: true, bonusMarks: [{ element: "earth", points: 1 }], manifestationId: "mf-christa" },
    ],
    script: GIFT_SCRIPT,
  };
  const snapshot: MeyEngineSnapshot = {
    day: "2026-12-16",
    quests: [quest],
    awards: [],
    board: [],
    manifestations: [
      { id: "mf-corrie", recipeId: "christmas-gift", status: "completed", rootCompleted: true },
      { id: "mf-christa", recipeId: "christmas-gift", status: "active", rootCompleted: false },
    ],
  };
  const actions = evaluateQuestScripts(snapshot);
  assert.ok(actions.some((a) => a.kind === "complete-part" && a.partId === "p-corrie"));
  assert.ok(actions.some((a) => a.kind === "uncomplete-part" && a.partId === "p-christa"));
});

test("christmas gifts: mystery root and wrong recipe never advance the part", () => {
  const quest: MeyEngineQuest = {
    id: "seed-christmas-gifts",
    multi: true,
    status: "active",
    done: false,
    primaryEye: "earth",
    bonusMarks: [],
    parts: [
      { id: "p-corrie", name: "Corrie", done: false, manifestationId: "mf-corrie" },
    ],
    script: GIFT_SCRIPT,
  };
  const mystery: MeyEngineSnapshot = {
    day: "2026-12-16",
    quests: [quest],
    awards: [],
    board: [],
    manifestations: [
      { id: "mf-corrie", recipeId: "christmas-gift", status: "active", rootCompleted: false },
    ],
  };
  assert.ok(!evaluateQuestScripts(mystery).some((a) => a.kind === "complete-part"));

  const wrongRecipe: MeyEngineSnapshot = {
    ...mystery,
    manifestations: [
      { id: "mf-corrie", recipeId: "meyavatar-festival", status: "completed", rootCompleted: true },
    ],
  };
  assert.ok(!evaluateQuestScripts(wrongRecipe).some((a) => a.kind === "complete-part"));
});

test("christmas gift graph is sequential: Ideate → Create → Wrap → gift", () => {
  const data = instantiateManifestationData("christmas-gift", { recipient: "Corrie", gift: "" });
  assert.ok(data);
  const byId = new Map(data.nodes.map((n) => [n.id, n] as const));
  assert.equal(byId.get("ideate")?.label, "Idea");
  assert.ok(
    byId.get("wrap")!.y < byId.get("create")!.y &&
      byId.get("create")!.y < byId.get("ideate")!.y,
    "steps run bottom to top: Idea, Create, Wrap",
  );
  const at = (nodes: typeof data.nodes) => (id: string) => manifestNodeState(nodes, data.edges, id);

  assert.equal(at(data.nodes)("ideate"), "available");
  assert.equal(at(data.nodes)("create"), "locked");
  assert.equal(at(data.nodes)("wrap"), "locked");
  assert.equal(at(data.nodes)("gift-root"), "locked");

  let applied = applyManifestNodeState(data.nodes, data.rootId, "ideate", "completed");
  assert.equal(at(applied.nodes)("create"), "available");
  assert.equal(at(applied.nodes)("wrap"), "locked");

  applied = applyManifestNodeState(applied.nodes, data.rootId, "create", "completed");
  assert.equal(at(applied.nodes)("wrap"), "available");
  assert.equal(at(applied.nodes)("gift-root"), "locked");

  applied = applyManifestNodeState(applied.nodes, data.rootId, "wrap", "completed");
  assert.equal(at(applied.nodes)("gift-root"), "available");

  applied = applyManifestNodeState(applied.nodes, data.rootId, "gift-root", "completed");
  assert.equal(applied.status, "completed");
});

test("award modes: once-per-day is idempotent against an existing bank", () => {
  const quest: MeyEngineQuest = {
    id: "q-daily",
    multi: false,
    status: "active",
    done: false,
    primaryEye: "sun",
    bonusMarks: [],
    parts: [],
    script: ["on transcend.changed", "when score.todayRaw >= 0", "do award 2 once-per-day"].join("\n"),
  };
  const snapshot: MeyEngineSnapshot = {
    day: "2026-12-16",
    quests: [quest],
    awards: [{ id: "q-daily:script:2026-12-16", questId: "q-daily", partId: null, day: "2026-12-16", points: 2 }],
    board: [],
    manifestations: [],
  };
  assert.ok(!evaluateQuestScripts(snapshot).some((a) => a.kind === "award"));
});
