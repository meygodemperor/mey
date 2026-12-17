/**
 * MeyFoundry offline-first layer for order progress (kit offline
 * queue law, @meymatrix/pwa/sync): an op may only be (re)queued on a
 * NETWORK failure — meyIsNetworkFailure classifies. Server refusals
 * (4xx with the RPC's message) are surfaced, never queued; flush
 * refusals dead-letter visibly (meyDeadLetterOps) with a replay path
 * (meyReplayDeadLetters) instead of a perpetual pending badge.
 *
 * Send now; a network failure queues the op in IndexedDB with its
 * client_op_id (the advance RPC is replay-safe on it, so a retry can
 * never double-move stock). postJson throws typed errors carrying
 * the HTTP status so the kit classifier can tell refusal from outage.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyDeadLetterOps,
  meyFlushOutbox,
  meyPendingOps,
  meyReplayDeadLetters,
  kickMeyFlush,
  type MeyDeadLetterOp,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import type { OrderStatus } from "./board-types";

export interface AdvanceOp {
  id: string; // == client_op_id
  updated_at: string;
  order_id: string;
  to: OrderStatus;
  note: string;
}

export const orderOpsStore = createMeySyncedStore<AdvanceOp>("meyfoundry-order-ops");

/** Typed failure: HTTP status rides along for meyIsNetworkFailure. */
export async function postJson(path: string, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw Object.assign(new Error(data.error || `Request failed (${res.status})`), {
      status: res.status,
    });
  }
}

/** Send now; throws typed errors — callers classify via meyIsNetworkFailure. */
export async function sendAdvance(op: AdvanceOp): Promise<void> {
  await postJson("/api/orders", {
    action: "advance",
    order_id: op.order_id,
    to: op.to,
    client_op_id: op.id,
    note: op.note,
  });
}

export async function enqueueAdvance(op: AdvanceOp): Promise<void> {
  await orderOpsStore.write(op);
  kickMeyFlush();
}

/**
 * Pending = still in the kit OUTBOX (not the mirror store — mirror
 * rows persist after flush/dead-letter and would badge forever).
 */
export async function listPendingAdvances(): Promise<AdvanceOp[]> {
  try {
    const ops = await meyPendingOps<AdvanceOp>();
    return ops
      .filter((o) => o.store === "meyfoundry-order-ops" && o.payload)
      .map((o) => o.payload as AdvanceOp);
  } catch {
    return [];
  }
}

/** Refused ops parked by the flush (kit dead-letter store), oldest first. */
export async function listDeadLetterAdvances(): Promise<MeyDeadLetterOp<AdvanceOp>[]> {
  try {
    const ops = await meyDeadLetterOps<AdvanceOp>();
    return ops.filter((o) => o.store === "meyfoundry-order-ops");
  } catch {
    return [];
  }
}

/** Re-queue dead letters for the next flush (call after fixing the cause). */
export async function replayDeadLetterAdvances(): Promise<number> {
  const n = await meyReplayDeadLetters();
  kickMeyFlush();
  return n;
}

export function newOpId(): string {
  return crypto.randomUUID();
}

export async function flushMeyFoundry(client: SupabaseClient): Promise<MeyFlushResult> {
  void client;
  return meyFlushOutbox({
    stores: ["meyfoundry-order-ops"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      if (op.store === "meyfoundry-order-ops") {
        // Typed throws let the kit classifier dead-letter refusals and
        // keep network failures queued for retry.
        await sendAdvance(op.payload as unknown as AdvanceOp);
      }
    },
  });
}
