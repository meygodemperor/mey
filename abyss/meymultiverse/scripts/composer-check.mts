/**
 * Pure-module proof: composer derivations + checker catalogue, run with
 *   node --experimental-strip-types scripts/composer-check.mts
 * Exercises the same functions the Hero seat, upsert route and Council
 * checker import. Exits non-zero on the first failed expectation.
 */
import { computeComposer, overageIf, calendarSortKey } from "../src/lib/composer.ts";
import { runChecker } from "../src/lib/checker.ts";

let failures = 0;
function eq(label: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "ok" : "FAIL"} ${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
  if (!ok) failures += 1;
}

const powers = [
  { id: "p1", name: "Tide", tiers: [{ label: "Spark", cost: 5 }, { label: "Lift", cost: 12 }] },
  { id: "p2", name: "Step", tiers: [{ label: "Blink", cost: 8 }, { label: "Vanish", cost: 30 }] },
];
eq("legal spend", computeComposer(100, powers, [
  { power_id: "p1", tier_index: 1 }, { power_id: "p2", tier_index: 0 },
]).spent, 20);
const over = computeComposer(20, powers, [
  { power_id: "p1", tier_index: 1 }, { power_id: "p2", tier_index: 1 },
]);
eq("overdrawn overage", [over.overdrawn, over.overage, over.remaining], [true, 22, -22]);
eq("candidate gate names overage", overageIf(20, powers, [{ power_id: "p1", tier_index: 0 }], { power_id: "p2", tier_index: 1 }).overage, 15);

const cal = { eras: [{ name: "First", months: [{ name: "A", days: 30 }, { name: "B", days: 30 }] }, { name: "Second", months: [{ name: "C", days: 10 }] }], today: { era: 0, month: 0, day: 1 } };
eq("calendar order", calendarSortKey(cal, 0, 0, 3) < calendarSortKey(cal, 0, 1, 1) && calendarSortKey(cal, 0, 1, 1) < calendarSortKey(cal, 1, 0, 1), true);

const base = {
  pool: 100, calendar: cal,
  entries: [
    { id: "e1", workspace_id: "w", kind: "character" as const, title: "Mara", body: "Ferryman.", status: "", created_at: "", updated_at: "" },
    { id: "e2", workspace_id: "w", kind: "event" as const, title: "Crossing", body: "First.", status: "", created_at: "", updated_at: "" },
  ],
  characters: [{ id: "c1", workspace_id: "w", entry_id: "e1", alias: "", status_flag: "active", died_era: null, died_month: null, died_day: null, notes: "", finished: false, created_at: "", updated_at: "" }],
  powers: powers.map((p) => ({ workspace_id: "w", description: "", provenance: "", created_at: "", updated_at: "", ...p })),
  grants: [{ id: "g1", workspace_id: "w", character_id: "c1", power_id: "p1", tier_index: 1, created_at: "", updated_at: "" }],
  relationships: [], places: [], events: [], issues: [],
};
eq("clean bible → no findings", runChecker(base as never).length, 0);

const dirty = structuredClone(base) as typeof base;
dirty.characters[0].status_flag = "dead";
dirty.characters[0].died_era = 0; dirty.characters[0].died_month = 0; dirty.characters[0].died_day = 2;
dirty.events = [{ id: "ev1", workspace_id: "w", entry_id: "e2", era_index: 0, month_index: 1, day: 1, actor_entry_id: "e1", place_entry_id: null, depends_on_event_id: null, created_at: "", updated_at: "" }];
dirty.entries.push({ id: "e3", workspace_id: "w", kind: "faction" as const, title: "Mara", body: "Duplicate name.", status: "", created_at: "", updated_at: "" });
dirty.issues = [{ id: "i1", workspace_id: "w", title: "Issue", spine: ["missing-entry"], created_at: "", updated_at: "" }];
const found = runChecker(dirty as never).map((f) => f.rule);
eq("dirty bible → C1? no, C2+C4+C8", found, ["C2", "C4", "C8"]);

// Fix the source rows (the game): un-duplicate, remove dead-actor event, drop gap.
const fixed = structuredClone(dirty) as typeof dirty;
fixed.characters[0].status_flag = "active"; fixed.characters[0].died_era = null; fixed.characters[0].died_month = null; fixed.characters[0].died_day = null;
fixed.events = []; fixed.entries = fixed.entries.filter((e) => e.id !== "e3"); fixed.issues[0].spine = ["e1"];
eq("fixed bible → clean again", runChecker(fixed as never).length, 0);

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log("composer+checker proof green");
