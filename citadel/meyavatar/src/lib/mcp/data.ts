/**
 * MeyAvatar MCP data — every read and write for one user. The service client
 * bypasses RLS, so `user_id` goes into every query; the code below never
 * omits it. Writes follow the app's own sync contract: same conflict keys,
 * client-owned ids (`j-<uuid>`, `m-<uuid>`), `updated_at` last-writer-wins —
 * so the PWA's outbox flush and realtime subscriptions converge cleanly.
 */
import { randomUUID } from "node:crypto";
import type { MeyGatewayElement } from "@meymatrix/ui";
import { meyMcpService } from "./service";
import { evaluateMeyQuestsForUser } from "./quest-eval";
import { meyMcpToday } from "./day";

const nowIso = (): string => new Date().toISOString();

// ---------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------

export interface MeyMcpAccount {
  id: string;
  email: string;
  created_at: string;
}

export async function meyMcpGetAccount(userId: string): Promise<MeyMcpAccount | null> {
  const { data, error } = await meyMcpService().auth.admin.getUserById(userId);
  if (error) throw error;
  const user = data.user;
  if (!user) return null;
  return { id: user.id, email: user.email ?? "", created_at: user.created_at ?? "" };
}

// ---------------------------------------------------------------------------
// Transcend board
// ---------------------------------------------------------------------------

export interface MeyMcpBoardRow {
  element: string;
  day: string;
  status: "off" | "done";
  note: string;
  /** Auto-completed row (system-set, no manual tap behind it): abyss by
   * derivation, cross while the Overcome Lust quest is active. */
  auto?: boolean;
  updated_at: string;
}

/** Failure auto-completion — mirrors meyAbyssAutoStatus in lib/transcend.ts
 * (kept local so the MCP route never pulls the client store module):
 * fires iff M ≥ 1 manual (non-auto) done among the other eleven AND
 * T < 11 total done — autos never enable it but do count toward the
 * all-done upper limit (M=10 + auto 11th → T=11 → no fire). */
function abyssAutoStatus(rows: MeyMcpBoardRow[]): "off" | "done" {
  const done = rows.filter((r) => r.element !== "abyss" && r.status === "done").length;
  const manualDone = rows.filter((r) => r.element !== "abyss" && r.status === "done" && !r.auto).length;
  return manualDone > 0 && done < 11 ? "done" : "off";
}

async function recomputeAbyssAuto(userId: string, day: string): Promise<void> {
  const rows = await meyMcpGetBoard(userId, day);
  const abyss = rows.find((r) => r.element === "abyss");
  if (abyss && !abyss.auto) return;
  const desired = abyssAutoStatus(rows);
  if (abyss?.status === desired) return;
  if (!abyss && desired === "off") return;
  const { error } = await meyMcpService()
    .from("meyavatar_transcend")
    .upsert(
      { user_id: userId, element: "abyss", day, status: desired, note: abyss?.note ?? "", auto: true, updated_at: nowIso() },
      { onConflict: "user_id,element,day" },
    );
  if (error) throw error;
}

/** Overcome Lust quest id — canonical seed in lib/quests.ts; client mirror
 * recomputeMeySacrificeAuto in lib/transcend.ts. Kept local here like the
 * abyss mirror above so the MCP route never pulls the client store module. */
const MEY_OVERCOME_LUST_QUEST_ID = "seed-overcome-lust";

/**
 * Overcome Lust auto-completion — mirrors recomputeMeySacrificeAuto:
 * while the permanent quest is active, sacrifice (cross) completes today
 * by itself. A manual cross row (auto falsy, including a manual off
 * today) persists for the day — sacrifice is deliberately NOT tap-locked
 * the way auto-abyss is; only auto/missing rows follow quest status.
 * Today only — past days are never rewritten.
 */
async function recomputeSacrificeAuto(userId: string, day: string, timezone?: string | null): Promise<void> {
  if (day !== meyMcpToday(timezone ?? null)) return;
  const { data: quest, error: questError } = await meyMcpService()
    .from("meyavatar_quests")
    .select("status")
    .eq("user_id", userId)
    .eq("id", MEY_OVERCOME_LUST_QUEST_ID)
    .maybeSingle();
  if (questError) throw questError;
  const active = (quest as { status: string } | null)?.status === "active";
  const rows = await meyMcpGetBoard(userId, day);
  const cross = rows.find((r) => r.element === "cross");
  if (cross && !cross.auto) return;
  const desired = active ? "done" : "off";
  if (cross?.status === desired) return;
  if (!cross && desired === "off") return;
  const { error } = await meyMcpService()
    .from("meyavatar_transcend")
    .upsert(
      { user_id: userId, element: "cross", day, status: desired, note: cross?.note ?? "", auto: true, updated_at: nowIso() },
      { onConflict: "user_id,element,day" },
    );
  if (error) throw error;
}

export async function meyMcpGetBoard(userId: string, day: string): Promise<MeyMcpBoardRow[]> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend")
    .select("element, day, status, note, auto, updated_at")
    .eq("user_id", userId)
    .eq("day", day);
  if (error) throw error;
  return (data ?? []) as MeyMcpBoardRow[];
}

export async function meyMcpGetHistory(userId: string, fromDay: string, toDay: string): Promise<MeyMcpBoardRow[]> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend")
    .select("element, day, status, note, auto, updated_at")
    .eq("user_id", userId)
    .gte("day", fromDay)
    .lte("day", toDay)
    .order("day", { ascending: false });
  if (error) throw error;
  return (data ?? []) as MeyMcpBoardRow[];
}

export async function meyMcpSetBoardStatus(
  userId: string,
  element: string,
  day: string,
  status: "off" | "done",
  note: string,
  timezone?: string | null,
): Promise<MeyMcpBoardRow> {
  /* Auto-failure tap-lock (abyss only) — mirrors writeMeyTranscend: an
   * auto-completed abyss row cannot be cancelled or flipped manual.
   * Cancelling is a no-op returning the row unchanged; a note-only edit
   * keeps the auto provenance. Manual abyss rows behave as before. */
  let preserveAuto = false;
  if (element === "abyss") {
    const existing = (await meyMcpGetBoard(userId, day)).find((r) => r.element === "abyss");
    if (existing?.auto && existing.status === "done") {
      if (status === "off" || note === existing.note) return existing;
      preserveAuto = true;
    }
  }
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend")
    // Explicit writes are manual: clear any prior auto flag so the tap persists.
    .upsert({ user_id: userId, element, day, status, note, auto: preserveAuto, updated_at: nowIso() }, { onConflict: "user_id,element,day" })
    .select("element, day, status, note, auto, updated_at")
    .single();
  if (error) throw error;
  // Failure auto-completion re-derives for the day (manual rows persist),
  // sacrifice follows Overcome Lust, then board writes converge scripted
  // quests (e.g. Microtranscendents) inline.
  await recomputeAbyssAuto(userId, day).catch(() => {});
  await recomputeSacrificeAuto(userId, day, timezone).catch(() => {});
  // Best-effort: the write already landed, and the next evaluation catches up.
  await evaluateMeyQuestsForUser(userId, meyMcpToday(timezone ?? null)).catch(() => {});
  return data as MeyMcpBoardRow;
}

// ---------------------------------------------------------------------------
// Exercise sets — the per-day log rows, position-keyed, upsert-only, with
// trailing rows dropped when the log shrinks (the app's own semantics).
// ---------------------------------------------------------------------------

export interface MeyMcpSetRow {
  element: string;
  day: string;
  idx: number;
  exercise: string;
  amount: number | null;
  verdict: "yes" | "no" | null;
  updated_at: string;
}

export interface MeyMcpSetInput {
  exercise: string;
  amount?: string | number | null;
  verdict?: "yes" | "no" | null;
}

async function meyMcpGetSetRows(
  userId: string,
  table: string,
  element: string,
  day: string,
): Promise<MeyMcpSetRow[]> {
  const { data, error } = await meyMcpService()
    .from(table)
    .select("element, day, idx, exercise, amount, verdict, updated_at")
    .eq("user_id", userId)
    .eq("element", element)
    .eq("day", day)
    .order("idx");
  if (error) throw error;
  return (data ?? []) as MeyMcpSetRow[];
}

async function meyMcpWriteSetRows(
  userId: string,
  table: string,
  element: string,
  day: string,
  sets: MeyMcpSetInput[],
): Promise<MeyMcpSetRow[]> {
  const rows = sets.map((set, idx) => ({
    user_id: userId,
    element,
    day,
    idx,
    exercise: set.exercise,
    amount: set.amount === "" || set.amount == null ? null : Number(set.amount),
    verdict: set.verdict ?? null,
    updated_at: nowIso(),
  }));
  if (rows.length > 0) {
    const { error } = await meyMcpService().from(table).upsert(rows, { onConflict: "user_id,element,day,idx" });
    if (error) throw error;
  }
  // Drop rows that fell off the end — a shorter log than before.
  const { data, error } = await meyMcpService()
    .from(table)
    .select("idx")
    .eq("user_id", userId)
    .eq("element", element)
    .eq("day", day)
    .gte("idx", rows.length);
  if (error) throw error;
  if ((data ?? []).length > 0) {
    const idxs = (data as Array<{ idx: number }>).map((row) => row.idx);
    const { error: deleteError } = await meyMcpService()
      .from(table)
      .delete()
      .eq("user_id", userId)
      .eq("element", element)
      .eq("day", day)
      .in("idx", idxs);
    if (deleteError) throw deleteError;
  }
  return meyMcpGetSetRows(userId, table, element, day);
}

export const meyMcpGetExerciseSets = (userId: string, element: string, day: string) =>
  meyMcpGetSetRows(userId, "meyavatar_transcend_exercise", element, day);

export const meyMcpSetExerciseSets = (
  userId: string,
  element: string,
  day: string,
  sets: MeyMcpSetInput[],
) => meyMcpWriteSetRows(userId, "meyavatar_transcend_exercise", element, day, sets);

export const meyMcpGetReadSets = (userId: string, element: string, day: string) =>
  meyMcpGetSetRows(userId, "meyavatar_transcend_read", element, day);

export const meyMcpSetReadSets = (
  userId: string,
  element: string,
  day: string,
  sets: MeyMcpSetInput[],
) => meyMcpWriteSetRows(userId, "meyavatar_transcend_read", element, day, sets);

// ---------------------------------------------------------------------------
// Exercise and read config — one row per eye, created lazily on first write.
// ---------------------------------------------------------------------------

export interface MeyMcpExerciseConfigRow {
  element: string;
  target_exercise: string;
  target_amount: number | null;
  exercises: Array<{ name: string; unit: string }>;
  updated_at: string;
}

export interface MeyMcpReadConfigRow {
  element: string;
  target_unit: string;
  target_amount: number | null;
  books: string[];
  updated_at: string;
}

export async function meyMcpGetExerciseConfig(
  userId: string,
  element: string,
): Promise<MeyMcpExerciseConfigRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend_exercise_config")
    .select("element, target_exercise, target_amount, exercises, updated_at")
    .eq("user_id", userId)
    .eq("element", element)
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpExerciseConfigRow) ?? null;
}

export async function meyMcpSetExerciseConfig(
  userId: string,
  element: string,
  input: { target_exercise: string; target_amount: number | null; exercises: Array<{ name: string; unit: string }> },
): Promise<MeyMcpExerciseConfigRow> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend_exercise_config")
    .upsert(
      { user_id: userId, element, target_exercise: input.target_exercise, target_amount: input.target_amount, exercises: input.exercises, updated_at: nowIso() },
      { onConflict: "user_id,element" },
    )
    .select("element, target_exercise, target_amount, exercises, updated_at")
    .single();
  if (error) throw error;
  return data as MeyMcpExerciseConfigRow;
}

export async function meyMcpGetReadConfig(userId: string, element: string): Promise<MeyMcpReadConfigRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend_read_config")
    .select("element, target_unit, target_amount, books, updated_at")
    .eq("user_id", userId)
    .eq("element", element)
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpReadConfigRow) ?? null;
}

export async function meyMcpSetReadConfig(
  userId: string,
  element: string,
  input: { target_unit: string; target_amount: number | null; books: string[] },
): Promise<MeyMcpReadConfigRow> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_transcend_read_config")
    .upsert(
      { user_id: userId, element, target_unit: input.target_unit, target_amount: input.target_amount, books: input.books, updated_at: nowIso() },
      { onConflict: "user_id,element" },
    )
    .select("element, target_unit, target_amount, books, updated_at")
    .single();
  if (error) throw error;
  return data as MeyMcpReadConfigRow;
}

// ---------------------------------------------------------------------------
// Enlighten journals
// ---------------------------------------------------------------------------

export interface MeyMcpJournalRow {
  id: string;
  title: string;
  day: string;
  eye: string;
  content: string;
  updated_at: string;
}

export async function meyMcpListJournals(
  userId: string,
  filter: { day?: string; eye?: string; limit?: number },
): Promise<MeyMcpJournalRow[]> {
  let query = meyMcpService()
    .from("meyavatar_enlighten_journals")
    .select("id, title, day, eye, content, updated_at")
    .eq("user_id", userId)
    .order("day", { ascending: false })
    .order("updated_at", { ascending: false });
  if (filter.day) query = query.eq("day", filter.day);
  if (filter.eye) query = query.eq("eye", filter.eye);
  if (filter.limit != null) query = query.limit(filter.limit);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as MeyMcpJournalRow[];
}

export async function meyMcpGetJournal(userId: string, id: string): Promise<MeyMcpJournalRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_enlighten_journals")
    .select("id, title, day, eye, content, updated_at")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpJournalRow) ?? null;
}

export interface MeyMcpJournalInput {
  title: string;
  eye: MeyGatewayElement;
  day: string;
  content: string;
}

export async function meyMcpCreateJournal(userId: string, input: MeyMcpJournalInput): Promise<MeyMcpJournalRow> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_enlighten_journals")
    .insert({
      id: `j-${randomUUID()}`,
      user_id: userId,
      title: input.title.trim() || "Untitled",
      day: input.day,
      eye: input.eye,
      content: input.content,
      updated_at: nowIso(),
    })
    .select("id, title, day, eye, content, updated_at")
    .single();
  if (error) throw error;
  return data as MeyMcpJournalRow;
}

export async function meyMcpUpdateJournal(
  userId: string,
  id: string,
  input: MeyMcpJournalInput,
): Promise<MeyMcpJournalRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_enlighten_journals")
    .update({
      title: input.title.trim() || "Untitled",
      eye: input.eye,
      day: input.day,
      content: input.content,
      updated_at: nowIso(),
    })
    .eq("user_id", userId)
    .eq("id", id)
    .select("id, title, day, eye, content, updated_at")
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpJournalRow) ?? null;
}

export async function meyMcpDeleteJournal(userId: string, id: string): Promise<boolean> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_enlighten_journals")
    .delete()
    .eq("user_id", userId)
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

// ---------------------------------------------------------------------------
// Enlighten mandalas
// ---------------------------------------------------------------------------

export type MeyMcpMandalaType = "sun" | "lightning" | "way";

export interface MeyMcpMandalaRow {
  id: string;
  title: string;
  type: MeyMcpMandalaType;
  words: Partial<Record<MeyGatewayElement, string>>;
  updated_at: string;
}

export async function meyMcpListMandalas(userId: string): Promise<MeyMcpMandalaRow[]> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mandalas")
    .select("id, title, type, words, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as MeyMcpMandalaRow[];
}

export async function meyMcpGetMandala(userId: string, id: string): Promise<MeyMcpMandalaRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mandalas")
    .select("id, title, type, words, updated_at")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpMandalaRow) ?? null;
}

export interface MeyMcpMandalaInput {
  title: string;
  type: MeyMcpMandalaType;
  words: Partial<Record<MeyGatewayElement, string>>;
}

export async function meyMcpCreateMandala(userId: string, input: MeyMcpMandalaInput): Promise<MeyMcpMandalaRow> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mandalas")
    .insert({
      id: `m-${randomUUID()}`,
      user_id: userId,
      title: input.title.trim() || "Untitled",
      type: input.type,
      words: input.words,
      updated_at: nowIso(),
    })
    .select("id, title, type, words, updated_at")
    .single();
  if (error) throw error;
  return data as MeyMcpMandalaRow;
}

export async function meyMcpUpdateMandala(
  userId: string,
  id: string,
  input: Partial<MeyMcpMandalaInput>,
): Promise<MeyMcpMandalaRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mandalas")
    .update({
      ...(input.title != null ? { title: input.title.trim() || "Untitled" } : {}),
      ...(input.type != null ? { type: input.type } : {}),
      ...(input.words != null ? { words: input.words } : {}),
      updated_at: nowIso(),
    })
    .eq("user_id", userId)
    .eq("id", id)
    .select("id, title, type, words, updated_at")
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpMandalaRow) ?? null;
}

export async function meyMcpDeleteMandala(userId: string, id: string): Promise<boolean> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_mandalas")
    .delete()
    .eq("user_id", userId)
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

// ---------------------------------------------------------------------------
// Seat state
// ---------------------------------------------------------------------------

export interface MeyMcpSeatRow {
  seat: string;
  state: Record<string, unknown>;
  updated_at: string;
}

export async function meyMcpGetSeatState(userId: string, seat: string): Promise<MeyMcpSeatRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_seat_state")
    .select("seat, state, updated_at")
    .eq("user_id", userId)
    .eq("seat", seat)
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpSeatRow) ?? null;
}

export interface MeyMcpBugReportInput {
  title: string;
  details?: string;
  context?: Record<string, unknown>;
}

export interface MeyMcpBugReportRow {
  id: string;
  title: string;
  details: string;
  context: Record<string, unknown>;
  status: "not_yet_completed" | "completed";
  /** Where completion was verified — dev only until deployed and checked live. */
  environment: "dev" | "production" | null;
  updated_at: string;
}

/** File a bug report — routed here by the primary agent when the user
 *  reports a bug in chat (notably while the laptop subagent is offline). */
export async function meyMcpCreateBugReport(
  userId: string,
  input: MeyMcpBugReportInput,
): Promise<MeyMcpBugReportRow> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_bug_reports")
    .insert({
      id: `bug-${randomUUID()}`,
      user_id: userId,
      title: input.title.trim() || "Bug report",
      details: input.details ?? "",
      context: input.context ?? {},
      status: "not_yet_completed",
      environment: null,
      updated_at: nowIso(),
    })
    .select("id, title, details, context, status, environment, updated_at")
    .single();
  if (error) throw error;
  return data as MeyMcpBugReportRow;
}

export async function meyMcpListBugReports(userId: string, limit = 20): Promise<MeyMcpBugReportRow[]> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_bug_reports")
    .select("id, title, details, context, status, environment, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as MeyMcpBugReportRow[];
}

/** Mark a bug report not yet completed or completed, recording WHERE the
 *  completion was verified (dev until deployed, production once live) so
 *  future sessions know what is still open and what still needs to ship. */
export async function meyMcpUpdateBugReportStatus(
  userId: string,
  id: string,
  status: "not_yet_completed" | "completed",
  environment?: "dev" | "production" | null,
): Promise<MeyMcpBugReportRow | null> {
  if (status === "completed" && !environment) {
    throw new Error("Completing a bug report requires environment: dev or production.");
  }
  const { data, error } = await meyMcpService()
    .from("meyavatar_bug_reports")
    .update({ status, environment: status === "completed" ? environment : null, updated_at: nowIso() })
    .eq("user_id", userId)
    .eq("id", id)
    .select("id, title, details, context, status, environment, updated_at")
    .maybeSingle();
  if (error) throw error;
  return (data as MeyMcpBugReportRow) ?? null;
}

export async function meyMcpSetSeatState(
  userId: string,
  seat: string,
  patch: Record<string, unknown>,
): Promise<MeyMcpSeatRow> {
  // Merge like the app: read the current state, spread the patch over it.
  const current = await meyMcpGetSeatState(userId, seat);
  const { data, error } = await meyMcpService()
    .from("meyavatar_seat_state")
    .upsert(
      { user_id: userId, seat, state: { ...(current?.state ?? {}), ...patch }, updated_at: nowIso() },
      { onConflict: "user_id,seat" },
    )
    .select("seat, state, updated_at")
    .single();
  if (error) throw error;
  return data as MeyMcpSeatRow;
}
