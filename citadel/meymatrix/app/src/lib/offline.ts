/**
 * MeyMatrix offline-first stores.
 *
 * Manual practice sessions logged away from signal land in the
 * IndexedDB outbox and sync through POST /api/sessions, where the
 * server deduplicates on client_session_id — a retried sync can
 * never double-count a run. The catalogue mirrors read-only.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface ManualSessionRow {
  id: string; // == client_session_id
  updated_at: string;
  scenario_slug: string;
  skill_id: string | null;
  duration_sec: number | null;
  score: number | null;
  heart_rate_avg: number | null;
  heart_rate_max: number | null;
  attempts: number;
  played_at: string;
}

export const sessionStore = createMeySyncedStore<ManualSessionRow>("meymatrix-sessions");

/** Queue a manual session for sync (offline path). Returns once stored locally. */
export async function enqueueSession(row: ManualSessionRow): Promise<void> {
  await sessionStore.write(row);
  kickMeyFlush();
}

export async function flushMeyMatrix(client: SupabaseClient): Promise<MeyFlushResult> {
  void client;
  return meyFlushOutbox({
    stores: ["meymatrix-sessions"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      if (op.store !== "meymatrix-sessions") return;
      const p = (op.payload ?? {}) as unknown as ManualSessionRow;
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_session_id: op.rowId,
          scenario_slug: p.scenario_slug,
          skill_id: p.skill_id,
          duration_sec: p.duration_sec,
          score: p.score,
          heart_rate_avg: p.heart_rate_avg,
          heart_rate_max: p.heart_rate_max,
          attempts: p.attempts,
          played_at: p.played_at,
        }),
      });
      if (!res.ok) throw new Error(`session sync failed (${res.status})`);
    },
  });
}

/** Submit a manual session now; on network failure, queue it in the outbox. */
export async function submitSession(row: ManualSessionRow): Promise<{
  ok: boolean;
  queued: boolean;
}> {
  try {
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_session_id: row.id,
        scenario_slug: row.scenario_slug,
        skill_id: row.skill_id,
        duration_sec: row.duration_sec,
        score: row.score,
        heart_rate_avg: row.heart_rate_avg,
        heart_rate_max: row.heart_rate_max,
        attempts: row.attempts,
        played_at: row.played_at,
      }),
    });
    if (!res.ok) throw new Error(`session failed (${res.status})`);
    return { ok: true, queued: false };
  } catch {
    await enqueueSession(row);
    return { ok: true, queued: true };
  }
}

export function newSessionId(): string {
  return crypto.randomUUID();
}
