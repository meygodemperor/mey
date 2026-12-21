/**
 * Quests — the water seat's work, local-first mirrors of the future
 * `meyavatar_quests` / `meyavatar_quest_awards` tables. A quest is single
 * (completes as one) or multi (each part completes on its own). Completing
 * writes the completion marks to today's transcend board — eyes already done
 * stay done and add nothing — and banks a one-shot award row per quest (or
 * per part) holding the bonus points. Bonus marks are pure score: they never
 * mark eyes done. The daily score is board dones + today's award points.
 */
import type { CSSProperties } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MeyGatewayElement } from "@meymatrix/ui";
import {
  createMeySyncedStore,
  meyDbDelete,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import { GATEWAY_TAGS } from "./gateway-tags";
import { randomUUID } from "./id";
import { meyUnconvergedRowIds } from "./unconverged";
import { MEY_MANIFEST_EVENT } from "./manifest";
import {
  MEY_CONTENT_CURATOR_QUEST_ID,
  MEY_OVERCOME_LUST_QUEST_ID,
  MEY_TRANSCEND_CHANGED_EVENT,
  meyToday,
  meyTranscendStore,
  readMeyTranscendToday,
  recomputeMeySacrificeAuto,
  writeMeyTranscend,
} from "./transcend";

export type MeyQuestStatus = "backlog" | "active" | "completed";

export interface MeyQuestBonusMark {
  element: MeyGatewayElement;
  points: number;
}

export interface MeyQuestPart {
  id: string;
  name: string;
  done: boolean;
  bonusMarks: MeyQuestBonusMark[];
  /** Bound manifestation — completing its root completes this part (convergent). */
  manifestationId?: string | null;
}

/** Engine state a script accumulates (threshold roll). Lives on the row. */
export interface MeyQuestScriptState {
  threshold?: number;
  closedThroughDay?: string;
  pendingThreshold?: number;
  pendingDay?: string;
}

export interface MeyQuestRow {
  id: string;
  updated_at: string;
  name: string;
  description: string;
  multi: boolean;
  status: MeyQuestStatus;
  /** Shown left of the quest name in the card. Doubles as the single
   * completion mark — completing marks this eye done for the day. */
  primaryEye: MeyGatewayElement;
  /** Single quests only — multi completion is all-parts-done. */
  done: boolean;
  /** Single quests only — multi quests carry bonus marks per part. */
  bonusMarks: MeyQuestBonusMark[];
  parts: MeyQuestPart[];
  /** Interpreted quest script (data, not code) — see `quest-script.ts`. */
  script?: string;
  /** Engine-accumulated state (threshold roll). Server-owned in practice. */
  scriptState?: MeyQuestScriptState;
}

export interface MeyQuestAwardRow {
  id: string;
  updated_at: string;
  day: string;
  questId: string;
  partId: string | null;
  /** Bonus points only — eye points count via the board itself. */
  points: number;
}

export interface MeyQuestInput {
  name: string;
  description: string;
  multi: boolean;
  primaryEye: MeyGatewayElement;
  bonusMarks: MeyQuestBonusMark[];
  script?: string;
  parts: Array<{
    id?: string;
    name: string;
    bonusMarks: MeyQuestBonusMark[];
    manifestationId?: string | null;
  }>;
}

/** Picker order — every eye the board can mark. */
export const MEY_QUEST_EYES = Object.keys(GATEWAY_TAGS) as MeyGatewayElement[];

const questsStore = createMeySyncedStore<MeyQuestRow>("quests");
const awardsStore = createMeySyncedStore<MeyQuestAwardRow>("quest-awards");

/** Live mirrors — the score and quest lists paint stored rows on first render. */
export const meyQuestsStore = questsStore;
export const meyQuestAwardsStore = awardsStore;

/** Fired after any quest write so live views (the score) refresh. */
export const MEY_QUESTS_EVENT = "meyquestschange";

function notifyQuestsChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MEY_QUESTS_EVENT));
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

function bonusPoints(marks: MeyQuestBonusMark[]): number {
  return marks.reduce((sum, mark) => sum + Math.max(0, Math.floor(mark.points)), 0);
}

export async function readMeyQuests(): Promise<MeyQuestRow[]> {
  return questsStore.readAll();
}

export async function readMeyQuest(questId: string): Promise<MeyQuestRow | null> {
  return questsStore.read(questId);
}

// ---------------------------------------------------------------------------
// Seeds — the two preview quests, written once (fixed ids, never duplicated).
// ---------------------------------------------------------------------------

function seedPart(
  questId: string,
  index: number,
  name: string,
  bonusMarks: MeyQuestBonusMark[],
  manifestationId?: string,
): MeyQuestPart {
  return {
    id: `${questId}-part-${index + 1}`,
    name,
    done: false,
    bonusMarks,
    manifestationId: manifestationId ?? null,
  };
}

/** The production scripts — also the grammar's worked examples. */
export const MEY_CHRISTMAS_GIFTS_SCRIPT = [
  "# Christmas Gifts — one part per gift manifestation",
  "on manifestation.completed",
  '  when event.recipeId = "christmas-gift"',
  "  do complete-part event.manifestationId",
].join("\n");

export const MEY_MICROTRANSCENDENTS_SCRIPT = [
  "# Microtranscendents — +1 standing bonus while today beats the bar",
  "on transcend.changed",
  "  when score.todayRaw > threshold",
  "  do award 1 while-holds",
].join("\n");

export const MEY_FESTIVAL_SCRIPT = [
  "# MeyAvatar Festival — crafting the festival completes the quest",
  "on manifestation.completed",
  '  when event.recipeId = "meyavatar-festival"',
  "  do complete-part event.manifestationId",
].join("\n");

/**
 * Overcome Lust — permanent and script-inert. The mechanic is the board
 * recompute (`recomputeMeySacrificeAuto` in transcend.ts, mirrored in the
 * cloud evaluator): while this quest is active, sacrifice (cross)
 * auto-completes daily; a manual off stands for that day. The script
 * itself never fires (score.today is never negative) — it exists so the
 * quest is system-managed like the other scripted seeds: no parts, no
 * awards, no manual complete/reopen, no completion state.
 */
export const MEY_OVERCOME_LUST_SCRIPT = [
  "# Overcome Lust — permanent. While active, sacrifice (cross) auto-completes",
  "# daily via the board recompute in lib/transcend.ts (mirrors failure",
  "# auto-completion): a manual off stands for that day, tomorrow completes",
  "# again. No parts, no awards, no completion — this script never fires.",
  "on transcend.changed",
  "  when score.today < 0",
  "  do award 0 while-holds",
].join("\n");

/**
 * Content Curator — repeatable daily earth quest. Manual completion banks
 * 1 earth bonus point, or 2 if the last completion was >= 3 calendar days
 * ago (two full missed days; 3rd day onward). Once per day. Never goes
 * terminal/completed — stays active. Dynamic gap logic is handled in
 * completeMeyQuest / server mirror (bespoke until the engine is generalized).
 */
export const MEY_CONTENT_CURATOR_SCRIPT = [
  "# Content Curator — manual daily completion (create content online).",
  "# Reward: 1 earth bonus; 2 if last completion was >= 3 days ago (catch-up).",
  "# Handled by quest-specific completion logic until engine is generalized.",
  "on transcend.changed",
  "  when score.today < 0",
  "  do award 0 while-holds",
].join("\n");

/** Pre-indentation seed scripts — migrated to the formatted form on sight. */
const LEGACY_SEED_SCRIPTS: Record<string, string> = {
  "seed-christmas-gifts": [
    "# Christmas Gifts — one part per gift manifestation",
    "on manifestation.completed",
    'when event.recipeId = "christmas-gift"',
    "do complete-part event.manifestationId",
  ].join("\n"),
  "seed-microtranscendents": [
    "# Microtranscendents — +1 standing bonus while today beats the bar",
    "on transcend.changed",
    "when score.todayRaw > threshold",
    "do award 1 while-holds",
  ].join("\n"),
  "seed-meyavatar-festival": [
    "# MeyAvatar Festival — crafting the festival completes the quest",
    "on manifestation.completed",
    'when event.recipeId = "meyavatar-festival"',
    "do complete-part event.manifestationId",
  ].join("\n"),
};

const SEED_CHRISTMAS_GIFTS: MeyQuestRow = {
  id: "seed-christmas-gifts",
  updated_at: "2026-12-16T00:00:00.000Z",
  name: "Christmas Gifts",
  description: "Manifest a whirlybird for Corrie, Christa, Wendy and Ruben.",
  multi: true,
  status: "active",
  done: false,
  primaryEye: "earth",
  bonusMarks: [],
  script: MEY_CHRISTMAS_GIFTS_SCRIPT,
  parts: [
    ["Corrie", "seed-gift-corrie"],
    ["Christa", "seed-gift-christa"],
    ["Wendy", "seed-gift-wendy"],
    ["Ruben", "seed-gift-brother"],
  ].map(([name, manifestationId], i) =>
    seedPart("seed-christmas-gifts", i, name, [{ element: "earth", points: 1 }], manifestationId),
  ),
};

const SEED_MICROTRANSCENDENTS: MeyQuestRow = {
  id: "seed-microtranscendents",
  updated_at: "2026-12-16T00:00:00.000Z",
  name: "Microtranscendents",
  description:
    "Finish stronger than yesterday. Beat the bar and the day pays a standing bonus — lose it, and the bonus goes with it.",
  multi: false,
  status: "active",
  done: false,
  primaryEye: "sky",
  bonusMarks: [],
  script: MEY_MICROTRANSCENDENTS_SCRIPT,
  parts: [],
};

const SEED_MEYAVATAR_FESTIVAL: MeyQuestRow = {
  id: "seed-meyavatar-festival",
  updated_at: "2026-12-16T00:00:00.000Z",
  name: "MeyAvatar Festival",
  description: "Complete the festival.",
  multi: true,
  status: "active",
  done: false,
  primaryEye: "sun",
  bonusMarks: [],
  script: MEY_FESTIVAL_SCRIPT,
  parts: [
    seedPart(
      "seed-meyavatar-festival",
      0,
      "Complete",
      [{ element: "sun", points: 5 }],
      "seed-meyavatar-festival",
    ),
  ],
};

const SEED_OVERCOME_LUST: MeyQuestRow = {
  id: MEY_OVERCOME_LUST_QUEST_ID,
  updated_at: "2026-12-21T00:00:00.000Z",
  name: "Overcome Lust",
  description:
    "Permanent quest — while active, sacrifice completes itself every day. Turn sacrifice off and the off stands for that day; tomorrow it completes again. Nothing to finish, nothing to win.",
  multi: false,
  status: "active",
  done: false,
  primaryEye: "cross",
  bonusMarks: [],
  script: MEY_OVERCOME_LUST_SCRIPT,
  parts: [],
};

const SEED_CONTENT_CURATOR: MeyQuestRow = {
  id: MEY_CONTENT_CURATOR_QUEST_ID,
  updated_at: "2026-12-21T00:00:00.000Z",
  name: "Content Curator",
  description: "Create content online. Complete once a day for an earth bonus — miss 3 days and the next completion pays double.",
  multi: false,
  status: "active",
  done: false,
  primaryEye: "earth",
  bonusMarks: [],
  script: MEY_CONTENT_CURATOR_SCRIPT,
  parts: [],
};

/** Seeds retired for having no logic yet — rows a previous seed wrote are
 * deleted (awards included) so they leave the shelf for good. */
const RETIRED_QUEST_IDS = ["seed-jesus-sacrifice", "seed-meyavatar-mvp", "seed-still-water"] as const;

/** Write the seed quests if they are missing; backfill fields introduced after
 * they first landed. Progress (status, done flags) is never touched. */
export async function ensureMeyQuestSeeds(): Promise<void> {
  for (const retiredId of RETIRED_QUEST_IDS) {
    if (!(await questsStore.read(retiredId))) continue;
    const awards = await awardsStore.readAll();
    for (const award of awards.filter((a) => a.questId === retiredId)) {
      await awardsStore.remove(award.id);
    }
    await questsStore.remove(retiredId);
    notifyQuestsChanged();
  }
  for (const seed of [SEED_CHRISTMAS_GIFTS, SEED_MICROTRANSCENDENTS, SEED_MEYAVATAR_FESTIVAL, SEED_OVERCOME_LUST, SEED_CONTENT_CURATOR]) {
    const existing = await questsStore.read(seed.id);
    if (!existing) {
      await questsStore.write(seed);
      continue;
    }
    const parts = seed.parts.map((seedPart) => {
      const kept = existing.parts.find((p) => p.id === seedPart.id);
      return {
        ...seedPart,
        done: kept?.done ?? false,
        manifestationId: seedPart.manifestationId ?? kept?.manifestationId ?? null,
      };
    });
    // Script + engine state are author/server-owned once present — seeds never clobber them.
    const merged: MeyQuestRow = {
      ...seed,
      status: existing.status,
      done: existing.done,
      parts,
      script:
        existing.script === LEGACY_SEED_SCRIPTS[seed.id] ? seed.script : existing.script ?? seed.script,
      scriptState: existing.scriptState,
    };
    if (JSON.stringify(merged) !== JSON.stringify(existing)) {
      await questsStore.write({ ...merged, updated_at: nowIso() });
    }
  }
  // Freshly seeded/activated Overcome Lust completes today's sacrifice
  // (no-op when the quest is not active or today carries a manual row).
  await recomputeMeySacrificeAuto(meyToday());
}

/** Primary eye with fallback for rows forged before it existed. */
export function questPrimaryEye(quest: MeyQuestRow): MeyGatewayElement {
  return quest.primaryEye ?? "sun";
}

// ---------------------------------------------------------------------------
// Completion — mark eyes done, bank the one-shot bonus award, move status.
// ---------------------------------------------------------------------------

/** Flip today's undone eyes to done (keeping notes). Returns the new dones. */
async function markEyesDone(elements: MeyGatewayElement[]): Promise<number> {
  const today = await readMeyTranscendToday();
  const byElement = new Map(today.map((row) => [row.element, row] as const));
  let newly = 0;
  for (const element of new Set(elements)) {
    const current = byElement.get(element);
    if (current?.status === "done") continue;
    newly += 1;
    await writeMeyTranscend(element, "done", current?.note ?? "");
  }
  return newly;
}

/**
 * Scorecard grade type — the water element's override, scoped to score
 * tags only via MeyEyeTag `cssVars`: Unbounded heading on the grade
 * glyphs, IBM Plex Mono label on the tag. Everywhere else the bound
 * theme's Oswald voice rules; the scorecard is the one deliberate
 * exception (element voicing must never leak fonts app-wide).
 */
export const MEY_SCORE_TAG_CSS_VARS = {
  "--font-label": '"IBM Plex Mono", ui-monospace, monospace',
  "--font-heading": '"Unbounded", system-ui, sans-serif',
} as CSSProperties;

/** Letter grade for a daily score. 12 caps the letter scale (A+);
 * beyond it the S tiers run 13–15, 16–20, 21–30, 31+. */
export function meyScoreGrade(score: number): string {
  if (score <= 0) return "F";
  if (score === 1) return "D-";
  if (score === 2) return "D";
  if (score === 3) return "D+";
  if (score === 4) return "C-";
  if (score === 5) return "C";
  if (score === 6) return "C+";
  if (score === 7) return "B-";
  if (score === 8) return "B";
  if (score === 9) return "B+";
  if (score === 10) return "A-";
  if (score === 11) return "A";
  if (score === 12) return "A+";
  if (score <= 15) return "S-";
  if (score <= 20) return "S";
  if (score <= 30) return "S+";
  return "S++";
}

/** Tag voice for a daily score — the journey: failure, sacrifice, labor,
 * stillness, growth, inspiration. */
export function meyScoreElement(score: number): MeyGatewayElement {
  if (score <= 0) return "cross";
  if (score <= 3) return "abyss";
  if (score <= 6) return "tree";
  if (score <= 9) return "water";
  if (score <= 12) return "wheel";
  return "earth";
}

/** Bank the bonus award once per quest/part — replays never double-dip. */
async function bankAward(questId: string, partId: string | null, points: number): Promise<void> {
  const id = `${questId}:${partId ?? "quest"}`;
  if (await awardsStore.read(id)) return;
  await awardsStore.write({ id, updated_at: nowIso(), day: meyToday(), questId, partId, points });
}

function dayDiffDays(fromDay: string, toDay: string): number {
  const a = Date.parse(`${fromDay}T00:00:00Z`);
  const b = Date.parse(`${toDay}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

/** Content Curator: 2 earth bonus if last completion was >= 3 calendar days ago, else 1. */
async function contentCuratorPoints(today: string): Promise<number> {
  const awards = (await awardsStore.readAll()).filter((a) => a.questId === MEY_CONTENT_CURATOR_QUEST_ID);
  const lastDay = awards.map((a) => a.day).filter(Boolean).sort().at(-1);
  if (!lastDay) return 1;
  const gap = dayDiffDays(lastDay, today);
  return gap >= 3 ? 2 : 1;
}

async function completeContentCuratorQuest(quest: MeyQuestRow): Promise<void> {
  const today = meyToday();
  const awardId = `${quest.id}:day:${today}`;
  if (await awardsStore.read(awardId)) return; // once per day
  await markEyesDone([quest.primaryEye ?? "earth"]);
  const points = await contentCuratorPoints(today);
  await awardsStore.write({ id: awardId, updated_at: nowIso(), day: today, questId: quest.id, partId: null, points });
  // Repeatable: stays active, never terminal.
  if (quest.status !== "active" || quest.done) {
    await questsStore.write({ ...quest, done: false, status: "active", updated_at: nowIso() });
  }
  notifyQuestsChanged();
}

/** Complete a single quest. No-op when multi, done, or missing. */
export async function completeMeyQuest(questId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest || quest.multi) return;
  if (quest.id === MEY_CONTENT_CURATOR_QUEST_ID) {
    await completeContentCuratorQuest(quest);
    return;
  }
  if (quest.done) return;
  await markEyesDone([quest.primaryEye ?? "sun"]);
  await bankAward(questId, null, bonusPoints(quest.bonusMarks));
  await questsStore.write({ ...quest, done: true, status: "completed", updated_at: nowIso() });
  notifyQuestsChanged();
}

/** Complete one part of a multi quest; all parts done completes the quest. */
export async function completeMeyQuestPart(questId: string, partId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest || !quest.multi) return;
  const part = quest.parts.find((p) => p.id === partId);
  if (!part || part.done) return;
  await markEyesDone([quest.primaryEye ?? "sun"]);
  await bankAward(questId, partId, bonusPoints(part.bonusMarks));
  const parts = quest.parts.map((p) => (p.id === partId ? { ...p, done: true } : p));
  const status: MeyQuestStatus = parts.every((p) => p.done) ? "completed" : quest.status;
  await questsStore.write({ ...quest, parts, status, updated_at: nowIso() });
  notifyQuestsChanged();
}

/**
 * Undo a single quest completion — reopens it and retracts the banked bonus
 * (re-completing banks it again). Board eyes stay as marked: a completion
 * can't tell its own marks from manual ones, so fix strays on the mandala.
 */
export async function uncompleteMeyQuest(questId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest || quest.multi) return;
  if (quest.id === MEY_CONTENT_CURATOR_QUEST_ID) {
    const today = meyToday();
    await awardsStore.remove(`${quest.id}:day:${today}`);
    await questsStore.write({ ...quest, done: false, status: "active", updated_at: nowIso() });
    notifyQuestsChanged();
    return;
  }
  if (!quest.done) return;
  await awardsStore.remove(`${questId}:quest`);
  await questsStore.write({ ...quest, done: false, status: "active", updated_at: nowIso() });
  notifyQuestsChanged();
}

/** Undo one part's completion — reopens the quest and retracts the bonus. */
export async function uncompleteMeyQuestPart(questId: string, partId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest || !quest.multi) return;
  const part = quest.parts.find((p) => p.id === partId);
  if (!part || !part.done) return;
  await awardsStore.remove(`${questId}:${partId}`);
  const parts = quest.parts.map((p) => (p.id === partId ? { ...p, done: false } : p));
  await questsStore.write({
    ...quest,
    parts,
    status: quest.status === "completed" ? "active" : quest.status,
    updated_at: nowIso(),
  });
  notifyQuestsChanged();
}

// ---------------------------------------------------------------------------
// Status flow — new quests land in backlog; completion auto-moves.
// ---------------------------------------------------------------------------

export async function createMeyQuest(input: MeyQuestInput): Promise<MeyQuestRow> {
  const id = newId("q");
  const quest: MeyQuestRow = {
    id,
    updated_at: nowIso(),
    name: input.name.trim(),
    description: input.description.trim(),
    multi: input.multi,
    status: "backlog",
    done: false,
    primaryEye: input.primaryEye,
    bonusMarks: input.multi ? [] : [...input.bonusMarks],
    script: input.script?.trim() ?? "",
    parts: input.multi
      ? input.parts.map((part, i) => ({
          id: `${id}-part-${i + 1}`,
          name: part.name.trim(),
          done: false,
          bonusMarks: [...part.bonusMarks],
          manifestationId: part.manifestationId ?? null,
        }))
      : [],
  };
  await questsStore.write(quest);
  notifyQuestsChanged();
  return quest;
}

/** Edit a quest — names, marks and parts change; progress survives by id. */
export async function updateMeyQuest(questId: string, input: MeyQuestInput): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest) return;
  const parts = input.multi
    ? input.parts.map((part, i) => {
        const kept = part.id ? quest.parts.find((p) => p.id === part.id) : undefined;
        return {
          id: part.id ?? `${questId}-part-${i + 1}`,
          name: part.name.trim(),
          done: kept?.done ?? false,
          bonusMarks: [...part.bonusMarks],
          manifestationId: part.manifestationId ?? kept?.manifestationId ?? null,
        };
      })
    : [];
  const status: MeyQuestStatus = input.multi
    ? parts.every((p) => p.done)
      ? "completed"
      : quest.status === "completed"
        ? "active"
        : quest.status
    : quest.status;
  await questsStore.write({
    ...quest,
    name: input.name.trim(),
    description: input.description.trim(),
    multi: input.multi,
    primaryEye: input.primaryEye,
    done: input.multi ? false : quest.done,
    bonusMarks: input.multi ? [] : [...input.bonusMarks],
    script: input.script?.trim() ?? "",
    parts,
    status,
    updated_at: nowIso(),
  });
  notifyQuestsChanged();
}

export async function activateMeyQuest(questId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest || quest.status === "active") return;
  // Singles are binary — reopening clears the done flag so it can run again
  // (the banked award keeps the bonus one-shot). Multi parts keep their
  // progress; finishing the undone ones completes it.
  await questsStore.write({
    ...quest,
    status: "active",
    done: quest.multi ? quest.done : false,
    updated_at: nowIso(),
  });
  notifyQuestsChanged();
  // Activating Overcome Lust completes today's sacrifice right away.
  if (questId === MEY_OVERCOME_LUST_QUEST_ID) {
    await recomputeMeySacrificeAuto(meyToday());
  }
}

export async function deleteMeyQuest(questId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest) return;
  await questsStore.remove(questId);
  const awards = await awardsStore.readAll();
  for (const award of awards.filter((a) => a.questId === questId)) {
    await awardsStore.remove(award.id);
  }
  notifyQuestsChanged();
}

export interface MeyQuestScore {
  score: number;
  dones: number;
  bonus: number;
}

/** Score split for any day — board dones plus banked bonus points that day. */
export async function readMeyQuestScoreBreakdownForDay(day: string): Promise<MeyQuestScore> {
  const [board, awards] = await Promise.all([meyTranscendStore.readAll(), awardsStore.readAll()]);
  const dones = board.filter((row) => row.day === day && row.status === "done").length;
  const bonus = awards
    .filter((award) => award.day === day)
    .reduce((sum, award) => sum + award.points, 0);
  return { score: dones + bonus, dones, bonus };
}

/** Today's score split — board dones plus banked bonus points. */
export async function readMeyQuestScoreBreakdownToday(): Promise<MeyQuestScore> {
  return readMeyQuestScoreBreakdownForDay(meyToday());
}

// ---------------------------------------------------------------------------
// Score — today's board dones plus today's banked bonus points.
// ---------------------------------------------------------------------------

export async function readMeyQuestScoreToday(): Promise<number> {
  return (await readMeyQuestScoreBreakdownToday()).score;
}

// ---------------------------------------------------------------------------
// Cloud evaluation ping — after any quest-relevant local write, ask the
// server to converge scripts against state. Online-only and silent on
// failure: an offline write simply gets caught up by the next evaluation
// once its rows sync (evaluation is state-based, nothing is ever missed).
// ---------------------------------------------------------------------------

export async function pingMeyQuestEvaluation(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await fetch("/api/quests/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ day: meyToday() }),
    });
  } catch {
    // Offline or transient — the next ping converges from state.
  }
}

/** Subscribe to board/manifestation/quest change events and ping (debounced). */
export function subscribeMeyQuestEvaluationTriggers(): () => void {
  if (typeof window === "undefined") return () => {};
  let timer: ReturnType<typeof setTimeout> | null = null;
  const kick = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pingMeyQuestEvaluation(), 600);
  };
  window.addEventListener(MEY_TRANSCEND_CHANGED_EVENT, kick);
  window.addEventListener(MEY_MANIFEST_EVENT, kick);
  window.addEventListener(MEY_QUESTS_EVENT, kick);
  return () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener(MEY_TRANSCEND_CHANGED_EVENT, kick);
    window.removeEventListener(MEY_MANIFEST_EVENT, kick);
    window.removeEventListener(MEY_QUESTS_EVENT, kick);
  };
}

// ---------------------------------------------------------------------------
// Flush — converge the mirrors with Supabase (LWW). Server-side retractions
// (standing buffs, part convergence) propagate as missing rows, so drops
// land locally whenever nothing is pending.
// ---------------------------------------------------------------------------

interface MeyQuestServerRow {
  id: string;
  name: string;
  description: string;
  multi: boolean;
  status: string;
  primary_eye: string;
  done: boolean;
  bonus_marks: MeyQuestBonusMark[];
  parts: MeyQuestPart[];
  script: string;
  script_state: MeyQuestScriptState;
  updated_at: string;
}

export async function flushMeyQuests(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox<MeyQuestRow>({
    stores: ["quests"],
    async pushOp(op) {
      if (op.store !== "quests") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_quests")
          .delete()
          .eq("user_id", user.id)
          .eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyQuestRow>;
      const { error } = await client.from("meyavatar_quests").upsert(
        {
          user_id: user.id,
          id: op.rowId,
          name: payload.name ?? "",
          description: payload.description ?? "",
          multi: payload.multi ?? false,
          status: payload.status ?? "backlog",
          primary_eye: payload.primaryEye ?? "sun",
          done: payload.done ?? false,
          bonus_marks: payload.bonusMarks ?? [],
          parts: payload.parts ?? [],
          script: payload.script ?? "",
          script_state: payload.scriptState ?? {},
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,id" },
      );
      if (error) throw error;
    },
  });

  // Unconverged includes dead-lettered refusals — see ./unconverged.
  const pending = await meyUnconvergedRowIds("quests");
  const { data: rows, error } = await client
    .from("meyavatar_quests")
    .select("id,name,description,multi,status,primary_eye,done,bonus_marks,parts,script,script_state,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  const serverIds = new Set<string>();
  for (const row of (rows ?? []) as MeyQuestServerRow[]) {
    serverIds.add(row.id);
    if (pending.has(row.id)) continue;
    const local = await meyDbGet<MeyQuestRow>("quests", row.id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("quests", {
        id: row.id,
        name: row.name,
        description: row.description,
        multi: row.multi,
        status: (row.status as MeyQuestStatus) || "backlog",
        primaryEye: (row.primary_eye as MeyGatewayElement) || "sun",
        done: row.done,
        bonusMarks: row.bonus_marks ?? [],
        parts: row.parts ?? [],
        script: row.script ?? "",
        scriptState: row.script_state ?? {},
        updated_at: row.updated_at,
      });
    }
  }
  if (pending.size === 0) {
    const local = await questsStore.readAll();
    for (const row of local) {
      if (!serverIds.has(row.id)) await meyDbDelete("quests", row.id);
    }
  }
  return result;
}

export async function flushMeyQuestAwards(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox<MeyQuestAwardRow>({
    stores: ["quest-awards"],
    async pushOp(op) {
      if (op.store !== "quest-awards") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_quest_awards")
          .delete()
          .eq("user_id", user.id)
          .eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyQuestAwardRow>;
      const { error } = await client.from("meyavatar_quest_awards").upsert(
        {
          user_id: user.id,
          id: op.rowId,
          quest_id: payload.questId ?? "",
          part_id: payload.partId ?? null,
          day: payload.day ?? "",
          points: payload.points ?? 0,
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,id" },
      );
      if (error) throw error;
    },
  });

  // Unconverged includes dead-lettered refusals — see ./unconverged.
  const pending = await meyUnconvergedRowIds("quest-awards");
  const { data: rows, error } = await client
    .from("meyavatar_quest_awards")
    .select("id,quest_id,part_id,day,points,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  const serverIds = new Set<string>();
  for (const row of (rows ?? []) as Array<{
    id: string; quest_id: string; part_id: string | null; day: string; points: number; updated_at: string;
  }>) {
    serverIds.add(row.id);
    if (pending.has(row.id)) continue;
    const local = await meyDbGet<MeyQuestAwardRow>("quest-awards", row.id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("quest-awards", {
        id: row.id,
        questId: row.quest_id,
        partId: row.part_id,
        day: row.day,
        points: row.points,
        updated_at: row.updated_at,
      });
    }
  }
  if (pending.size === 0) {
    const local = await awardsStore.readAll();
    for (const row of local) {
      if (!serverIds.has(row.id)) await awardsStore.remove(row.id);
    }
  }
  return result;
}
