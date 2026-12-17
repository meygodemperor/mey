/**
 * MeyHeroix offline-first layer.
 *
 * UI truth for signed-in actions lives in IndexedDB first: Support/Inspired
 * toggles and challenge objective ticks are written to outbox stores before
 * any network call, then POSTed to route handlers (reactions/objectives)
 * which mint ledger impact server-side. The flush (registered in
 * MeyPwaMount) drains the outbox on reconnect; op ids are idempotent
 * server-side so a retry can never double-mint.
 *
 * Public reads (feed, hero cards, board) render server-side and stream
 * updates over Supabase Realtime; the last-known action state (which deeds
 * I supported, which objectives I banked) mirrors here via meyDbPut so a
 * signed-in offline session still shows its own ticks.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import type { ReactionKind } from "./types";

export interface ReactionOp {
  id: string; // == client_op_id
  updated_at: string;
  deed_id: string;
  kind: ReactionKind;
  on: boolean;
}

export interface ObjectiveOp {
  id: string; // == client_op_id
  updated_at: string;
  objective_id: string;
  done: boolean;
}

export interface AcceptOp {
  id: string; // == client_op_id
  updated_at: string;
  challenge_id: string;
}

export const reactionStore = createMeySyncedStore<ReactionOp>("meyheroix-reactions");
export const objectiveStore = createMeySyncedStore<ObjectiveOp>("meyheroix-objectives");
export const acceptStore = createMeySyncedStore<AcceptOp>("meyheroix-accepts");

export const ACTION_STATE_STORE = "meyheroix-action-state";

export interface ActionStateRow {
  id: string; // hero id
  updated_at: string;
  myReactions: Record<string, ReactionKind[]>; // deedId -> kinds
  doneObjectives: string[];
  acceptedChallenges: string[];
}

export async function readActionState(heroId: string): Promise<ActionStateRow | null> {
  try {
    const row = await meyDbGet(ACTION_STATE_STORE, heroId);
    return (row as ActionStateRow | null) ?? null;
  } catch {
    return null;
  }
}

export async function writeActionState(row: ActionStateRow): Promise<void> {
  try {
    await meyDbPut(ACTION_STATE_STORE, row as unknown as Record<string, unknown>);
  } catch {
    /* IDB unavailable (SSR/private mode) — server state still renders */
  }
}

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

/** Send now; on network failure the caller has already queued the outbox op. */
export async function sendReaction(op: ReactionOp): Promise<boolean> {
  return postJson("/api/reactions", {
    client_op_id: op.id,
    deed_id: op.deed_id,
    kind: op.kind,
    on: op.on,
  });
}

export async function sendObjective(op: ObjectiveOp): Promise<boolean> {
  return postJson("/api/objectives", {
    client_op_id: op.id,
    objective_id: op.objective_id,
    done: op.done,
  });
}

export async function sendAccept(op: AcceptOp): Promise<boolean> {
  return postJson("/api/challenges/accept", {
    client_op_id: op.id,
    challenge_id: op.challenge_id,
  });
}

export async function enqueueReaction(op: ReactionOp): Promise<void> {
  await reactionStore.write(op);
  kickMeyFlush();
}

export async function enqueueObjective(op: ObjectiveOp): Promise<void> {
  await objectiveStore.write(op);
  kickMeyFlush();
}

export async function enqueueAccept(op: AcceptOp): Promise<void> {
  await acceptStore.write(op);
  kickMeyFlush();
}

export function newOpId(): string {
  return crypto.randomUUID();
}

export async function flushMeyHeroix(client: SupabaseClient): Promise<MeyFlushResult> {
  void client;
  return meyFlushOutbox({
    stores: ["meyheroix-reactions", "meyheroix-objectives", "meyheroix-accepts"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      if (op.store === "meyheroix-reactions") {
        const ok = await sendReaction(op.payload as unknown as ReactionOp);
        if (!ok) throw new Error("reaction sync failed");
      } else if (op.store === "meyheroix-objectives") {
        const ok = await sendObjective(op.payload as unknown as ObjectiveOp);
        if (!ok) throw new Error("objective sync failed");
      } else if (op.store === "meyheroix-accepts") {
        const ok = await sendAccept(op.payload as unknown as AcceptOp);
        if (!ok) throw new Error("accept sync failed");
      }
    },
  });
}
