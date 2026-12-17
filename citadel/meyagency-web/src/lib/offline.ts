/**
 * MeyAgency offline-first layer for quest progress.
 *
 * Objective checks are written to the outbox store before any network
 * call, then POSTed to /api/acceptances/checks (route handler owns the
 * acceptance-ownership rule). The flush (registered in MeyPwaMount)
 * drains on reconnect; ops carry acceptance+objective ids and the
 * server applies them idempotently (check row upsert / delete), so a
 * retry can never double-apply. Public reads (HQ, worlds, market)
 * render server-side and stream over Supabase Realtime.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface ObjectiveCheckOp {
  id: string; // acceptance_id:objective_id (stable dedupe key)
  updated_at: string;
  acceptance_id: string;
  objective_id: string;
  checked: boolean;
}

export const objectiveCheckStore = createMeySyncedStore<ObjectiveCheckOp>("meyagency-checks");

async function postJson(path: string, body: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Send now; the caller has already queued the op for the flush. */
export async function sendObjectiveCheck(op: ObjectiveCheckOp): Promise<boolean> {
  return postJson("/api/acceptances/checks", {
    acceptance_id: op.acceptance_id,
    objective_id: op.objective_id,
    checked: op.checked,
  });
}

export async function enqueueObjectiveCheck(op: ObjectiveCheckOp): Promise<void> {
  await objectiveCheckStore.write(op);
  kickMeyFlush();
}

export function newOpId(): string {
  return crypto.randomUUID();
}

export async function flushMeyAgency(client: SupabaseClient): Promise<MeyFlushResult> {
  void client;
  return meyFlushOutbox({
    stores: ["meyagency-checks"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      if (op.store === "meyagency-checks") {
        const ok = await sendObjectiveCheck(op.payload as unknown as ObjectiveCheckOp);
        if (!ok) throw new Error("objective-check sync failed");
      }
    },
  });
}
