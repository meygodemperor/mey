/**
 * Quests — the water seat's work, local-first mirrors of the future
 * `meyavatar_quests` / `meyavatar_quest_awards` tables. A quest is single
 * (completes as one) or multi (each part completes on its own). Completing
 * writes the completion marks to today's transcend board — eyes already done
 * stay done and add nothing — and banks a one-shot award row per quest (or
 * per part) holding the bonus points. Bonus marks are pure score: they never
 * mark eyes done. The daily score is board dones + today's award points.
 */
import type { MeyGatewayElement } from "@meymatrix/ui";
import { createMeySyncedStore } from "@meymatrix/pwa/sync";
import { GATEWAY_TAGS } from "./gateway-tags";
import { randomUUID } from "./id";
import { meyToday, readMeyTranscendToday, writeMeyTranscend } from "./transcend";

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
  parts: Array<{
    id?: string;
    name: string;
    bonusMarks: MeyQuestBonusMark[];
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
): MeyQuestPart {
  return {
    id: `${questId}-part-${index + 1}`,
    name,
    done: false,
    bonusMarks,
  };
}

const SEED_JESUS_SACRIFICE: MeyQuestRow = {
  id: "seed-jesus-sacrifice",
  updated_at: "2026-11-21T00:00:00.000Z",
  name: "Jesus Sacrifice",
  description: "Reveal yourself to those in the local area.",
  multi: true,
  status: "active",
  done: false,
  primaryEye: "cross",
  bonusMarks: [],
  parts: [
    "Bellville Presbyterian Church",
    "Bellville Methodist Church (Boston Society)",
    "Ethiopian Orthodox Church",
    "Our Lady of Fatima Catholic Church",
    "NG Kerk Bellville-Wes",
    "NG Kerk Bellville (Moedergemeente)",
    "Church of the Transfiguration (Anglican)",
    "Bellville Baptist Church",
    "Kingdom Hall of Jehovah's Witnesses",
    "Vredelust NG Kerk",
    "Shofar Boston",
  ].map((name, i) => seedPart("seed-jesus-sacrifice", i, name, [{ element: "cross", points: 1 }])),
};

const SEED_MEYAVATAR_MVP: MeyQuestRow = {
  id: "seed-meyavatar-mvp",
  updated_at: "2026-11-21T00:00:00.000Z",
  name: "MeyAvatar MVP",
  description: "Build out MeyAvatar.",
  multi: true,
  status: "active",
  done: false,
  primaryEye: "sun",
  bonusMarks: [],
  parts: ["Manifest", "Evolve", "Fire", "Transcend", "Quests", "Citadel", "Enlighten"].map(
    (name, i) =>
      seedPart("seed-meyavatar-mvp", i, name, [{ element: "sun", points: 1 }]),
  ),
};

const SEED_STILL_WATER: MeyQuestRow = {
  id: "seed-still-water",
  updated_at: "2026-11-21T00:00:00.000Z",
  name: "Still Water",
  description: "Sit still for eleven minutes.",
  multi: false,
  status: "active",
  done: false,
  primaryEye: "air",
  bonusMarks: [{ element: "air", points: 1 }],
  parts: [],
};

/** Write the seed quests if they are missing; backfill fields introduced after
 * they first landed. Progress (status, done flags) is never touched. */
export async function ensureMeyQuestSeeds(): Promise<void> {
  for (const seed of [SEED_JESUS_SACRIFICE, SEED_MEYAVATAR_MVP, SEED_STILL_WATER]) {
    const existing = await questsStore.read(seed.id);
    if (!existing) {
      await questsStore.write(seed);
      continue;
    }
    const parts = seed.parts.map((seedPart) => {
      const kept = existing.parts.find((p) => p.id === seedPart.id);
      return { ...seedPart, done: kept?.done ?? false };
    });
    const merged: MeyQuestRow = { ...seed, status: existing.status, done: existing.done, parts };
    if (JSON.stringify(merged) !== JSON.stringify(existing)) {
      await questsStore.write({ ...merged, updated_at: nowIso() });
    }
  }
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
  if (score <= 12) return "sky";
  return "earth";
}

/** Bank the bonus award once per quest/part — replays never double-dip. */
async function bankAward(questId: string, partId: string | null, points: number): Promise<void> {
  const id = `${questId}:${partId ?? "quest"}`;
  if (await awardsStore.read(id)) return;
  await awardsStore.write({ id, updated_at: nowIso(), day: meyToday(), questId, partId, points });
}

/** Complete a single quest. No-op when multi, done, or missing. */
export async function completeMeyQuest(questId: string): Promise<void> {
  const quest = await questsStore.read(questId);
  if (!quest || quest.multi || quest.done) return;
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
  if (!quest || quest.multi || !quest.done) return;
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
    parts: input.multi
      ? input.parts.map((part, i) => ({
          id: `${id}-part-${i + 1}`,
          name: part.name.trim(),
          done: false,
          bonusMarks: [...part.bonusMarks],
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

/** Today's score split — board dones plus banked bonus points. */
export async function readMeyQuestScoreBreakdownToday(): Promise<MeyQuestScore> {
  const day = meyToday();
  const [board, awards] = await Promise.all([readMeyTranscendToday(), awardsStore.readAll()]);
  const dones = board.filter((row) => row.status === "done").length;
  const bonus = awards
    .filter((award) => award.day === day)
    .reduce((sum, award) => sum + award.points, 0);
  return { score: dones + bonus, dones, bonus };
}

// ---------------------------------------------------------------------------
// Score — today's board dones plus today's banked bonus points.
// ---------------------------------------------------------------------------

export async function readMeyQuestScoreToday(): Promise<number> {
  return (await readMeyQuestScoreBreakdownToday()).score;
}
