/**
 * MeySuperpower offline-first stores.
 *
 * Lesson bundles mirror into IndexedDB (the study runner reads the
 * mirror); attempts made offline land in the outbox store and sync
 * through POST /api/attempts, where the server grades idempotently
 * on the client attempt id — a retried sync can never double-count.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyDbPut,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import type { ExerciseClient, LessonRow, StepRow } from "./board-types";

export interface LessonBundleRow {
  id: string;
  updated_at: string;
  lesson: LessonRow;
  steps: StepRow[];
  exercises: ExerciseClient[];
}

export interface AttemptOutboxRow {
  id: string; // == client attempt id
  updated_at: string;
  exercise_id: string;
  answer: Record<string, unknown>;
  hints_used: number;
  time_ms: number;
  drill: boolean;
}

export const lessonStore = createMeySyncedStore<LessonBundleRow>("meysuperpower-lessons");
export const attemptStore = createMeySyncedStore<AttemptOutboxRow>("meysuperpower-attempts");

/** Fetch one lesson bundle (browser client, RLS reads) and mirror it. */
export async function fetchAndCacheLesson(
  client: SupabaseClient,
  lessonId: string,
): Promise<LessonBundleRow | null> {
  const [lessonRes, stepsRes, exRes] = await Promise.all([
    client.from("meysuperpower_lessons").select("*").eq("id", lessonId).maybeSingle(),
    client.from("meysuperpower_lesson_steps").select("*").eq("lesson_id", lessonId).order("sort"),
    client
      .from("meysuperpower_exercises")
      .select("id,lesson_id,kind,prompt,prompt_data,hint,sort")
      .eq("lesson_id", lessonId)
      .order("sort"),
  ]);
  if (lessonRes.error || !lessonRes.data) return null;
  const row: LessonBundleRow = {
    id: lessonId,
    updated_at: new Date().toISOString(),
    lesson: lessonRes.data as LessonRow,
    steps: (stepsRes.data ?? []) as StepRow[],
    exercises: (exRes.data ?? []) as ExerciseClient[],
  };
  await meyDbPut("meysuperpower-lessons", row as unknown as Record<string, unknown>);
  return row;
}

/** Queue an attempt for sync (offline path). Returns once stored locally. */
export async function enqueueAttempt(row: AttemptOutboxRow): Promise<void> {
  await attemptStore.write(row);
  kickMeyFlush();
}

export async function flushMeySuperpower(client: SupabaseClient): Promise<MeyFlushResult> {
  return meyFlushOutbox({
    stores: ["meysuperpower-lessons", "meysuperpower-attempts"],
    async pullStore(storeName) {
      if (storeName !== "meysuperpower-lessons") return [];
      const { data: lessons, error } = await client
        .from("meysuperpower_lessons")
        .select("*")
        .order("sort");
      if (error) throw error;
      const rows: LessonBundleRow[] = [];
      for (const lesson of lessons ?? []) {
        const bundle = await fetchAndCacheLesson(client, lesson.id as string);
        if (bundle) rows.push(bundle);
      }
      return rows as unknown as Record<string, unknown>[];
    },
    async pushOp(op) {
      if (op.store !== "meysuperpower-attempts") return; // lesson mirrors are read-only
      const payload = (op.payload ?? {}) as unknown as AttemptOutboxRow;
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_attempt_id: op.rowId,
          exercise_id: payload.exercise_id,
          answer: payload.answer,
          hints_used: payload.hints_used,
          time_ms: payload.time_ms,
          drill: payload.drill,
        }),
      });
      if (!res.ok) throw new Error(`attempt sync failed (${res.status})`);
    },
  });
}

/** Submit an attempt now; on network failure, queue it in the outbox. */
export async function submitAttempt(row: AttemptOutboxRow): Promise<{
  ok: boolean;
  queued: boolean;
  result?: Record<string, unknown>;
}> {
  try {
    const res = await fetch("/api/attempts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_attempt_id: row.id,
        exercise_id: row.exercise_id,
        answer: row.answer,
        hints_used: row.hints_used,
        time_ms: row.time_ms,
        drill: row.drill,
      }),
    });
    if (!res.ok) throw new Error(`attempt failed (${res.status})`);
    return { ok: true, queued: false, result: (await res.json()) as Record<string, unknown> };
  } catch {
    await enqueueAttempt(row);
    return { ok: true, queued: true };
  }
}

export function newAttemptId(): string {
  return crypto.randomUUID();
}
