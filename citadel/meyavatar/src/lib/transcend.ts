/**
 * Transcend daily board — local-first mirror of `meyavatar_transcend`.
 * Rows are keyed by device-local day, so a new day reads empty (all off)
 * with no reset job. Missing row means off.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { GATEWAY_ORDER, type MeyGatewayElement } from "@meymatrix/ui";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import {
  createMeySyncedStore,
  meyDbDelete,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import { meyUnconvergedRowIds } from "./unconverged";

export type MeyTranscendStatus = "off" | "done";

export interface MeyTranscendRow {
  id: string;
  element: string;
  day: string;
  status: MeyTranscendStatus;
  note: string;
  /**
   * Auto-completed state (abyss failure derivation; cross sacrifice while
   * the Overcome Lust quest is active): the system set this row, no manual
   * tap behind it. Manual writes always clear the flag and then persist
   * regardless of the other eyes (see meyAbyssAutoStatus).
   */
  auto?: boolean;
  updated_at: string;
}

/** Day key for a Date — `YYYY-MM-DD`, the board's day shape everywhere. */
export function meyDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Device-local day — the board's reset boundary. Days start at 3am, so the
 * small hours still belong to yesterday. */
export function meyToday(): string {
  const now = new Date();
  if (now.getHours() < 3) now.setDate(now.getDate() - 1);
  return meyDayKey(now);
}

/** Fired after every board write so quest evaluation can converge scripts. */
export const MEY_TRANSCEND_CHANGED_EVENT = "meytranscendchanged";

const transcendStore = createMeySyncedStore<MeyTranscendRow>("transcend");

/** Live mirror — backs `useMeyStoreRows` so the board paints stored rows on first render. */
export const meyTranscendStore = transcendStore;

export async function readMeyTranscendToday(): Promise<MeyTranscendRow[]> {
  const day = meyToday();
  const rows = await transcendStore.readAll();
  return rows.filter((row) => row.day === day);
}

function dispatchTranscendChanged(element: string, day: string, status: MeyTranscendStatus): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(MEY_TRANSCEND_CHANGED_EVENT, { detail: { element, day, status } }),
    );
  }
}

/**
 * Failure auto-completion: abyss completes by itself exactly when the day
 * is a partial effort — at least one ACTUAL (manual, non-auto) completion
 * among the other eleven eyes, and not all eleven done. Autos are invalid
 * for the lower bound (the Overcome Lust auto-sacrifice alone never
 * triggers failure) but valid for the upper limit: manual=10 plus the
 * auto-completed 11th reaches T=11 and failure un-autos. Pure derivation
 * from one day's rows. (Score counting elsewhere still reads stored rows
 * as-is — only this derivation, and therefore the stored abyss row,
 * changes.)
 */
export function meyAbyssAutoStatus(
  rows: Array<Pick<MeyTranscendRow, "element" | "status" | "auto">>,
): MeyTranscendStatus {
  const total = GATEWAY_ORDER.length - 1;
  const done = rows.filter((row) => row.element !== "abyss" && row.status === "done").length;
  const manualDone = rows.filter(
    (row) => row.element !== "abyss" && row.status === "done" && !row.auto,
  ).length;
  return manualDone > 0 && done < total ? "done" : "off";
}

/**
 * Recompute one day's abyss auto-state. A manual abyss row (auto falsy,
 * including every pre-auto row) always persists as the user set it; only
 * auto rows (or a missing row) follow the derivation. Writes go straight
 * to the store so this never recurses through the manual write path.
 */
export async function recomputeMeyAbyssAuto(day: string): Promise<void> {
  const rows = (await transcendStore.readAll()).filter((row) => row.day === day);
  const abyss = rows.find((row) => row.element === "abyss");
  if (abyss && !abyss.auto) return;
  const desired = meyAbyssAutoStatus(rows);
  if (abyss?.status === desired) return;
  if (!abyss && desired === "off") return;
  await transcendStore.write({
    id: `abyss:${day}`,
    element: "abyss",
    day,
    status: desired,
    note: abyss?.note ?? "",
    auto: true,
    updated_at: new Date().toISOString(),
  });
  dispatchTranscendChanged("abyss", day, desired);
}

/**
 * Overcome Lust quest id — the canonical seed row lives in lib/quests.ts;
 * the id is defined here so board recomputes never import the quests
 * module (it imports this one).
 */
export const MEY_OVERCOME_LUST_QUEST_ID = "seed-overcome-lust";
export const MEY_CONTENT_CURATOR_QUEST_ID = "seed-content-curator";

/**
 * Overcome Lust auto-completion — mirrors the abyss pattern above for the
 * sacrifice (cross) eye. While the permanent quest is active, cross
 * completes today by itself; a manual cross row (auto falsy, including a
 * manual off today) persists for that day, and the next day — a fresh row
 * set — completes again. Today only: past days are never rewritten, so
 * activating the quest cannot falsify history. Inactive quest: auto rows
 * fall back off, manual rows still persist. Writes go straight to the
 * store so this never recurses through the manual write path.
 */
export async function recomputeMeySacrificeAuto(day: string): Promise<void> {
  if (day !== meyToday()) return;
  let active = false;
  try {
    const quest = await meyDbGet<{ status?: string }>("quests", MEY_OVERCOME_LUST_QUEST_ID);
    active = quest?.status === "active";
  } catch {
    return;
  }
  const rows = (await transcendStore.readAll()).filter((row) => row.day === day);
  const cross = rows.find((row) => row.element === "cross");
  if (cross && !cross.auto) return;
  const desired: MeyTranscendStatus = active ? "done" : "off";
  if (cross?.status === desired) return;
  if (!cross && desired === "off") return;
  await transcendStore.write({
    id: `cross:${day}`,
    element: "cross",
    day,
    status: desired,
    note: cross?.note ?? "",
    auto: true,
    updated_at: new Date().toISOString(),
  });
  dispatchTranscendChanged("cross", day, desired);
}

export async function writeMeyTranscend(
  element: MeyGatewayElement,
  status: MeyTranscendStatus,
  note: string,
): Promise<void> {
  const day = meyToday();
  const id = `${element}:${day}`;
  /* Auto-failure tap-lock (abyss only): an auto-completed abyss row
   * cannot be cancelled or flipped manual by a tap — the write is a
   * no-op (a note-only edit keeps the auto provenance). Manual abyss
   * rows are untouched: completing/cancelling them behaves as before.
   * Sacrifice is deliberately NOT locked this way — Overcome Lust
   * relies on the manual off persisting for the day instead. */
  if (element === "abyss") {
    const existing = (await transcendStore.readAll()).find(
      (row) => row.element === "abyss" && row.day === day,
    );
    if (existing?.auto && existing.status === "done") {
      if (status === "off" || note === existing.note) return;
      await transcendStore.write({
        ...existing,
        note,
        updated_at: new Date().toISOString(),
      });
      dispatchTranscendChanged(element, day, status);
      await recomputeMeyAbyssAuto(day);
      await recomputeMeySacrificeAuto(day);
      return;
    }
  }
  /* Every explicit write is manual — including abyss taps on manual
   * rows, which then persist against the auto derivation until tapped
   * again. */
  await transcendStore.write({
    id,
    element,
    day,
    status,
    note,
    auto: false,
    updated_at: new Date().toISOString(),
  });
  dispatchTranscendChanged(element, day, status);
  await recomputeMeyAbyssAuto(day);
  await recomputeMeySacrificeAuto(day);
}

export async function flushMeyTranscend(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["transcend"],
    async pushOp(op) {
      if (op.store !== "transcend") return;
      if (op.op === "remove") {
        const [element, day] = op.rowId.split(":");
        const { error } = await client
          .from("meyavatar_transcend")
          .delete()
          .eq("user_id", user.id)
          .eq("element", element)
          .eq("day", day);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyTranscendRow>;
      const { error } = await client.from("meyavatar_transcend").upsert(
        {
          user_id: user.id,
          element: payload.element ?? "",
          day: payload.day ?? "",
          status: payload.status ?? "off",
          note: payload.note ?? "",
          auto: payload.auto ?? false,
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,element,day" },
      );
      if (error) throw error;
    },
  });

  // Unconverged = outbox-pending ∪ dead-lettered (refused). A refused
  // push leaves the outbox via dead-letter; counting only the outbox
  // made the sweep below delete the local row the server never got.
  const pending = await meyUnconvergedRowIds("transcend");
  // Pull every day — the citadel's history view rides this mirror, so the
  // whole board converges here, not just today. Rows are owner-gated by RLS,
  // and the merge below only lands rows newer than the local copy.
  const { data: rows, error } = await client
    .from("meyavatar_transcend")
    .select("element,day,status,note,auto,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  const serverIds = new Set<string>();
  for (const row of (rows ?? []) as Array<{
    element: string;
    day: string;
    status: MeyTranscendStatus;
    note: string;
    auto?: boolean;
    updated_at: string;
  }>) {
    const id = `${row.element}:${row.day}`;
    serverIds.add(id);
    if (pending.has(id)) continue;
    const local = await meyDbGet<MeyTranscendRow>("transcend", id);
    // Strictly newer only — equal timestamps are already merged, and
    // re-putting them would churn the snapshot (and re-render every
    // reading page) on each flush for no data change.
    if (!local || row.updated_at > local.updated_at) {
      await meyDbPut("transcend", { ...row, id });
    }
  }
  // Drop local rows the server no longer has — but never while this store
  // still has unconverged ops (queued, or dead-lettered after a refusal —
  // their push hasn't landed yet). Without this, a
  // mark whose op was dropped after too many failed attempts (e.g. the
  // 2026-12-11 grant revocation) stayed "done" locally forever, diverging
  // from every other device. Same guard as the set-log pulls below.
  if (pending.size === 0) {
    const local = await transcendStore.readAll();
    for (const row of local) {
      if (!serverIds.has(row.id)) await meyDbDelete("transcend", row.id);
    }
  }
  // History backfill: every mirrored day's abyss row re-derives unless it
  // carries a manual tap. Runs after the merge so pulled days resolve too;
  // writes enqueue sync ops for the next flush.
  const days = [...new Set((await transcendStore.readAll()).map((row) => row.day))];
  for (const day of days) {
    await recomputeMeyAbyssAuto(day);
  }
  // Overcome Lust: today's sacrifice follows the quest's active state
  // (today only — past days are never rewritten by this derivation).
  await recomputeMeySacrificeAuto(meyToday());
  return result;
}

// ---------------------------------------------------------------------------
// Realtime — the board live across sessions. Rows are owner-gated by RLS,
// so no user_id filter is needed; events for other days are ignored and
// the debounced pull reuses the flush merge (pending ops are skipped, so
// our own echoes can never clobber queued writes).
// ---------------------------------------------------------------------------

/** Subscribe to the board's changes; `onRows` fires with today's fresh rows.
 * Every day's event pulls — the flush converges the whole mirror, so the
 * citadel's history view stays live too. */
export function subscribeMeyTranscendToday(
  client: SupabaseClient,
  onRows: (rows: MeyTranscendRow[]) => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const pull = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void flushMeyTranscend(client)
        .then(() => readMeyTranscendToday())
        .then(onRows)
        .catch(() => {});
    }, 1000);
  };
  return subscribeTableChanges(client, {
    table: "meyavatar_transcend",
    onEvent: () => pull(),
  });
}

// ---------------------------------------------------------------------------
// Exercise sets — the per-day log rows. Position-keyed, upsert-only (the UI
// has no row deletion). Missing day rows mean an empty log.
// ---------------------------------------------------------------------------

export type MeyTranscendSet = {
  id: string;
  element: string;
  day: string;
  idx: number;
  exercise: string;
  amount: string;
  verdict: "yes" | "no" | null;
  updated_at: string;
};

export interface MeyTranscendSetInput {
  exercise: string;
  amount: string;
  verdict: "yes" | "no" | null;
}

const exerciseStore = createMeySyncedStore<MeyTranscendSet>("transcend-exercise");

/** Live mirror for the exercise log rows. */
export const meyTranscendExerciseStore = exerciseStore;

export async function readMeyTranscendSets(
  element: MeyGatewayElement,
  day: string,
): Promise<MeyTranscendSet[]> {
  const rows = await exerciseStore.readAll();
  return rows
    .filter((row) => row.element === element && row.day === day)
    .sort((a, b) => a.idx - b.idx);
}

export async function writeMeyTranscendSets(
  element: MeyGatewayElement,
  day: string,
  sets: MeyTranscendSetInput[],
): Promise<void> {
  const prefix = `${element}:${day}:`;
  const nextIds = new Set<string>();
  for (let idx = 0; idx < sets.length; idx++) {
    const id = `${prefix}${idx}`;
    nextIds.add(id);
    await exerciseStore.write({
      id,
      element,
      day,
      idx,
      exercise: sets[idx].exercise,
      amount: sets[idx].amount,
      verdict: sets[idx].verdict,
      updated_at: new Date().toISOString(),
    });
  }
  // Drop local rows that fell off the end (shorter log than before).
  const existing = await exerciseStore.readAll();
  for (const row of existing) {
    if (row.id.startsWith(prefix) && !nextIds.has(row.id)) await exerciseStore.remove(row.id);
  }
}

export async function flushMeyTranscendSets(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["transcend-exercise"],
    async pushOp(op) {
      if (op.store !== "transcend-exercise") return;
      if (op.op === "remove") {
        const [element, day, idx] = op.rowId.split(":");
        const { error } = await client
          .from("meyavatar_transcend_exercise")
          .delete()
          .eq("user_id", user.id)
          .eq("element", element)
          .eq("day", day)
          .eq("idx", Number(idx));
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyTranscendSet>;
      const { error } = await client.from("meyavatar_transcend_exercise").upsert(
        {
          user_id: user.id,
          element: payload.element ?? "",
          day: payload.day ?? "",
          idx: typeof payload.idx === "number" ? payload.idx : 0,
          exercise: payload.exercise ?? "",
          amount: payload.amount === "" || payload.amount == null ? null : Number(payload.amount),
          verdict: payload.verdict ?? null,
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,element,day,idx" },
      );
      if (error) throw error;
    },
  });

  const day = meyToday();
  const pendingIds = await meyUnconvergedRowIds("transcend-exercise");
  const pendingDirty = pendingIds.size > 0;
  const { data: rows, error } = await client
    .from("meyavatar_transcend_exercise")
    .select("element,day,idx,exercise,amount,verdict,updated_at")
    .eq("user_id", user.id)
    .eq("day", day);
  if (error) throw error;
  const serverIds = new Set<string>();
  for (const row of (rows ?? []) as Array<{
    element: string;
    day: string;
    idx: number;
    exercise: string;
    amount: number | null;
    verdict: "yes" | "no" | null;
    updated_at: string;
  }>) {
    const id = `${row.element}:${row.day}:${row.idx}`;
    serverIds.add(id);
    if (pendingIds.has(id)) continue;
    const local = await meyDbGet<MeyTranscendSet>("transcend-exercise", id);
    const merged: MeyTranscendSet = {
      id,
      element: row.element,
      day: row.day,
      idx: row.idx,
      exercise: row.exercise,
      amount: row.amount == null ? "" : String(row.amount),
      verdict: row.verdict,
      updated_at: row.updated_at,
    };
    if (!local || row.updated_at >= local.updated_at) await meyDbPut("transcend-exercise", merged);
  }
  // Drop local rows the server no longer has — but never while this store
  // still has queued ops (their push hasn't landed yet).
  if (!pendingDirty) {
    const local = await exerciseStore.readAll();
    for (const row of local) {
      if (row.day === day && !serverIds.has(row.id)) await meyDbDelete("transcend-exercise", row.id);
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Exercise config — one row per eye, day-independent. Created lazily on the
// first customization; the code defaults rule until then.
// ---------------------------------------------------------------------------

export type MeyTranscendExerciseConfig = {
  id: string;
  element: string;
  targetExercise: string;
  targetAmount: string;
  exercises: Array<{ name: string; unit: string }>;
  updated_at: string;
};

export interface MeyTranscendExerciseConfigInput {
  targetExercise: string;
  targetAmount: string;
  exercises: Array<{ name: string; unit: string }>;
}

const exerciseConfigStore = createMeySyncedStore<MeyTranscendExerciseConfig>(
  "transcend-exercise-config",
);

/** Live mirror for the per-eye exercise config. */
export const meyTranscendExerciseConfigStore = exerciseConfigStore;

export function exerciseConfigId(element: MeyGatewayElement): string {
  return element;
}

export async function readMeyTranscendConfig(
  element: MeyGatewayElement,
): Promise<MeyTranscendExerciseConfig | null> {
  return exerciseConfigStore.read(exerciseConfigId(element));
}

export async function writeMeyTranscendConfig(
  element: MeyGatewayElement,
  config: MeyTranscendExerciseConfigInput,
): Promise<void> {
  await exerciseConfigStore.write({
    id: exerciseConfigId(element),
    element,
    targetExercise: config.targetExercise,
    targetAmount: config.targetAmount,
    exercises: config.exercises,
    updated_at: new Date().toISOString(),
  });
}

export async function flushMeyTranscendConfig(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["transcend-exercise-config"],
    async pushOp(op) {
      if (op.store !== "transcend-exercise-config") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_transcend_exercise_config")
          .delete()
          .eq("user_id", user.id)
          .eq("element", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyTranscendExerciseConfig>;
      const { error } = await client.from("meyavatar_transcend_exercise_config").upsert(
        {
          user_id: user.id,
          element: payload.element ?? "",
          target_exercise: payload.targetExercise ?? "",
          target_amount:
            payload.targetAmount === "" || payload.targetAmount == null
              ? null
              : Number(payload.targetAmount),
          exercises: (payload.exercises ?? []) as Array<{ name: string; unit: string }>,
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,element" },
      );
      if (error) throw error;
    },
  });

  const pendingDirty = (await meyUnconvergedRowIds("transcend-exercise-config")).size > 0;
  if (!pendingDirty) {
    const { data: rows, error } = await client
      .from("meyavatar_transcend_exercise_config")
      .select("element,target_exercise,target_amount,exercises,updated_at")
      .eq("user_id", user.id);
    if (error) throw error;
    for (const row of (rows ?? []) as Array<{
      element: string;
      target_exercise: string;
      target_amount: number | null;
      exercises: Array<{ name: string; unit: string }>;
      updated_at: string;
    }>) {
      const id = row.element;
      const local = await meyDbGet<MeyTranscendExerciseConfig>("transcend-exercise-config", id);
      if (!local || row.updated_at >= local.updated_at) {
        await meyDbPut("transcend-exercise-config", {
          id,
          element: row.element,
          targetExercise: row.target_exercise,
          targetAmount: row.target_amount == null ? "" : String(row.target_amount),
          exercises: Array.isArray(row.exercises) ? row.exercises : [],
          updated_at: row.updated_at,
        });
      }
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Read sets — the per-day log rows. Position-keyed, upsert-only (the UI
// has no row deletion). Missing day rows mean an empty log.
// ---------------------------------------------------------------------------

export type MeyTranscendReadSet = {
  id: string;
  element: string;
  day: string;
  idx: number;
  book: string;
  amount: string;
  verdict: "yes" | "no" | null;
  updated_at: string;
};

export interface MeyTranscendReadSetInput {
  book: string;
  amount: string;
  verdict: "yes" | "no" | null;
}

const readStore = createMeySyncedStore<MeyTranscendReadSet>("transcend-read");

/** Live mirror for the read log rows. */
export const meyTranscendReadStore = readStore;

export async function readMeyTranscendReadSets(
  element: MeyGatewayElement,
  day: string,
): Promise<MeyTranscendReadSet[]> {
  const rows = await readStore.readAll();
  return rows
    .filter((row) => row.element === element && row.day === day)
    .sort((a, b) => a.idx - b.idx);
}

/** Latest completed (`yes`) book across all days in the local mirror. */
export async function latestYesBookLocal(element: MeyGatewayElement): Promise<string | null> {
  const rows = await readStore.readAll();
  const done = rows.filter((row) => row.element === element && row.verdict === "yes");
  done.sort((a, b) => (a.day === b.day ? b.idx - a.idx : a.day < b.day ? 1 : -1));
  return done[0]?.book ?? null;
}

export async function writeMeyTranscendReadSets(
  element: MeyGatewayElement,
  day: string,
  sets: MeyTranscendReadSetInput[],
): Promise<void> {
  const prefix = `${element}:${day}:`;
  const nextIds = new Set<string>();
  for (let idx = 0; idx < sets.length; idx++) {
    const id = `${prefix}${idx}`;
    nextIds.add(id);
    await readStore.write({
      id,
      element,
      day,
      idx,
      book: sets[idx].book,
      amount: sets[idx].amount,
      verdict: sets[idx].verdict,
      updated_at: new Date().toISOString(),
    });
  }
  // Drop local rows that fell off the end (shorter log than before).
  const existing = await readStore.readAll();
  for (const row of existing) {
    if (row.id.startsWith(prefix) && !nextIds.has(row.id)) await readStore.remove(row.id);
  }
}

export async function flushMeyTranscendReadSets(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["transcend-read"],
    async pushOp(op) {
      if (op.store !== "transcend-read") return;
      if (op.op === "remove") {
        const [element, day, idx] = op.rowId.split(":");
        const { error } = await client
          .from("meyavatar_transcend_read")
          .delete()
          .eq("user_id", user.id)
          .eq("element", element)
          .eq("day", day)
          .eq("idx", Number(idx));
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyTranscendReadSet>;
      const { error } = await client.from("meyavatar_transcend_read").upsert(
        {
          user_id: user.id,
          element: payload.element ?? "",
          day: payload.day ?? "",
          idx: typeof payload.idx === "number" ? payload.idx : 0,
          book: payload.book ?? "",
          amount: payload.amount === "" || payload.amount == null ? null : Number(payload.amount),
          verdict: payload.verdict ?? null,
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,element,day,idx" },
      );
      if (error) throw error;
    },
  });

  const day = meyToday();
  const pendingIds = await meyUnconvergedRowIds("transcend-read");
  const pendingDirty = pendingIds.size > 0;
  const { data: rows, error } = await client
    .from("meyavatar_transcend_read")
    .select("element,day,idx,book,amount,verdict,updated_at")
    .eq("user_id", user.id)
    .eq("day", day);
  if (error) throw error;
  const serverIds = new Set<string>();
  for (const row of (rows ?? []) as Array<{
    element: string;
    day: string;
    idx: number;
    book: string;
    amount: number | null;
    verdict: "yes" | "no" | null;
    updated_at: string;
  }>) {
    const id = `${row.element}:${row.day}:${row.idx}`;
    serverIds.add(id);
    if (pendingIds.has(id)) continue;
    const local = await meyDbGet<MeyTranscendReadSet>("transcend-read", id);
    const merged: MeyTranscendReadSet = {
      id,
      element: row.element,
      day: row.day,
      idx: row.idx,
      book: row.book,
      amount: row.amount == null ? "" : String(row.amount),
      verdict: row.verdict,
      updated_at: row.updated_at,
    };
    if (!local || row.updated_at >= local.updated_at) await meyDbPut("transcend-read", merged);
  }
  // Drop local rows the server no longer has — but never while this store
  // still has queued ops (their push hasn't landed yet).
  if (!pendingDirty) {
    const local = await readStore.readAll();
    for (const row of local) {
      if (row.day === day && !serverIds.has(row.id)) await meyDbDelete("transcend-read", row.id);
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Read config — one row per eye, day-independent. Created lazily on the
// first customization; the code defaults rule until then.
// ---------------------------------------------------------------------------

export type MeyTranscendReadConfig = {
  id: string;
  element: string;
  targetUnit: string;
  targetAmount: string;
  books: string[];
  updated_at: string;
};

export interface MeyTranscendReadConfigInput {
  targetUnit: string;
  targetAmount: string;
  books: string[];
}

const readConfigStore = createMeySyncedStore<MeyTranscendReadConfig>("transcend-read-config");

/** Live mirror for the per-eye read config. */
export const meyTranscendReadConfigStore = readConfigStore;

export function readConfigId(element: MeyGatewayElement): string {
  return element;
}

export async function readMeyTranscendReadConfig(
  element: MeyGatewayElement,
): Promise<MeyTranscendReadConfig | null> {
  return readConfigStore.read(readConfigId(element));
}

export async function writeMeyTranscendReadConfig(
  element: MeyGatewayElement,
  config: MeyTranscendReadConfigInput,
): Promise<void> {
  await readConfigStore.write({
    id: readConfigId(element),
    element,
    targetUnit: config.targetUnit,
    targetAmount: config.targetAmount,
    books: config.books,
    updated_at: new Date().toISOString(),
  });
}

export async function flushMeyTranscendReadConfig(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["transcend-read-config"],
    async pushOp(op) {
      if (op.store !== "transcend-read-config") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_transcend_read_config")
          .delete()
          .eq("user_id", user.id)
          .eq("element", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyTranscendReadConfig>;
      const { error } = await client.from("meyavatar_transcend_read_config").upsert(
        {
          user_id: user.id,
          element: payload.element ?? "",
          target_unit: payload.targetUnit ?? "",
          target_amount:
            payload.targetAmount === "" || payload.targetAmount == null
              ? null
              : Number(payload.targetAmount),
          books: (payload.books ?? []) as string[],
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,element" },
      );
      if (error) throw error;
    },
  });

  const pendingDirty = (await meyUnconvergedRowIds("transcend-read-config")).size > 0;
  if (!pendingDirty) {
    const { data: rows, error } = await client
      .from("meyavatar_transcend_read_config")
      .select("element,target_unit,target_amount,books,updated_at")
      .eq("user_id", user.id);
    if (error) throw error;
    for (const row of (rows ?? []) as Array<{
      element: string;
      target_unit: string;
      target_amount: number | null;
      books: string[];
      updated_at: string;
    }>) {
      const id = row.element;
      const local = await meyDbGet<MeyTranscendReadConfig>("transcend-read-config", id);
      if (!local || row.updated_at >= local.updated_at) {
        await meyDbPut("transcend-read-config", {
          id,
          element: row.element,
          targetUnit: row.target_unit,
          targetAmount: row.target_amount == null ? "" : String(row.target_amount),
          books: Array.isArray(row.books) ? row.books : [],
          updated_at: row.updated_at,
        });
      }
    }
  }
  return result;
}
