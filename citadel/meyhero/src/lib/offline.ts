/**
 * MeyHero offline-first layer.
 *
 * UI truth for signed-in actions lives in IndexedDB first: attestations
 * and logged deeds are written to outbox stores before any network call,
 * then POSTed to route handlers (/api/deeds) which own quorum/mint logic
 * server-side. The flush (registered in MeyPwaMount) drains the outbox on
 * reconnect; op ids are idempotent server-side (attest unique pair,
 * deed client_op_id unique) so a retry can never double-post or
 * double-mint.
 *
 * Public reads (feed, board, places) render server-side and stream
 * updates over Supabase Realtime.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface AttestOp {
  id: string; // == client_op_id
  updated_at: string;
  deed_id: string;
}

export interface LogDeedOp {
  id: string; // == client_op_id stored on the deed row
  updated_at: string;
  title: string;
  body: string;
  place: string;
  tags: string[];
  hp: number;
  photo_url: string | null;
  photo_credit: string;
  photo_source: "commons" | "upload";
  commons_query: string;
}

export const attestStore = createMeySyncedStore<AttestOp>("meyhero-attests");
export const logDeedStore = createMeySyncedStore<LogDeedOp>("meyhero-log-deeds");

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
export async function sendAttest(op: AttestOp): Promise<boolean> {
  return postJson("/api/deeds", {
    action: "attest",
    client_op_id: op.id,
    deed_id: op.deed_id,
  });
}

export async function sendLogDeed(op: LogDeedOp): Promise<boolean> {
  return postJson("/api/deeds", {
    action: "log",
    client_op_id: op.id,
    title: op.title,
    body: op.body,
    place: op.place,
    tags: op.tags,
    hp: op.hp,
    photo_url: op.photo_url,
    photo_credit: op.photo_credit,
    photo_source: op.photo_source,
    commons_query: op.commons_query,
  });
}

export async function enqueueAttest(op: AttestOp): Promise<void> {
  await attestStore.write(op);
  kickMeyFlush();
}

export async function enqueueLogDeed(op: LogDeedOp): Promise<void> {
  await logDeedStore.write(op);
  kickMeyFlush();
}

export function newOpId(): string {
  return crypto.randomUUID();
}

export async function flushMeyHero(client: SupabaseClient): Promise<MeyFlushResult> {
  void client;
  return meyFlushOutbox({
    stores: ["meyhero-attests", "meyhero-log-deeds"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      if (op.store === "meyhero-attests") {
        const ok = await sendAttest(op.payload as unknown as AttestOp);
        if (!ok) throw new Error("attest sync failed");
      } else if (op.store === "meyhero-log-deeds") {
        const ok = await sendLogDeed(op.payload as unknown as LogDeedOp);
        if (!ok) throw new Error("log-deed sync failed");
      }
    },
  });
}
