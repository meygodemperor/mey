/**
 * MeyFoundry offline-first layer for order progress.
 *
 * UI truth for status advances lives in IndexedDB first: when the
 * forgemaster flips an order offline (or the POST fails), the advance
 * op is queued in the synced store with a client_op_id, then flushed
 * to /api/orders which calls the atomic advance RPC. The RPC is
 * replay-safe on that op id (last_client_op_id), so a retry can never
 * double-move stock. The workshop board reads pending ops from the
 * local store to badge rows that are queued-not-yet-flushed.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyFlushOutbox,
  kickMeyFlush,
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

/** Send now; on network failure the caller has already queued the op. */
export async function sendAdvance(op: AdvanceOp): Promise<boolean> {
  return postJson("/api/orders", {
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

export async function listPendingAdvances(): Promise<AdvanceOp[]> {
  try {
    return await orderOpsStore.readAll();
  } catch {
    return [];
  }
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
        const ok = await sendAdvance(op.payload as unknown as AdvanceOp);
        if (!ok) throw new Error("advance sync failed");
      }
    },
  });
}
