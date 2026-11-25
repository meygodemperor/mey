/**
 * Seat state — the first local-first store. The IndexedDB mirror is what the
 * seats render; `flushMeySeatState` converges it with
 * `meyavatar_seat_state`, oldest op first, last-writer-wins per row.
 * Server rows only replace local rows that have nothing pending.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  meyPendingOps,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface MeySeatStateRow {
  id: string;
  state: Record<string, unknown>;
  updated_at: string;
}

const seatStore = createMeySyncedStore<MeySeatStateRow>("seat-state");

/** Live mirror for seat state. */
export const meySeatStateStore = seatStore;

export function readMeySeatState(seat: string): Promise<MeySeatStateRow | null> {
  return seatStore.read(seat);
}

export function readAllMeySeatState(): Promise<MeySeatStateRow[]> {
  return seatStore.readAll();
}

/** Merge a patch into the local row now; the op queue carries it later. */
export async function writeMeySeatState(seat: string, patch: Record<string, unknown>): Promise<void> {
  const now = new Date().toISOString();
  const current = await seatStore.read(seat);
  await seatStore.write({
    id: seat,
    state: { ...(current?.state ?? {}), ...patch },
    updated_at: now,
  });
}

export async function flushMeySeatState(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["seat-state"],
    async pushOp(op) {
      if (op.store !== "seat-state") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_seat_state")
          .delete()
          .eq("user_id", user.id)
          .eq("seat", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeySeatStateRow>;
      const { error } = await client.from("meyavatar_seat_state").upsert(
        {
          user_id: user.id,
          seat: op.rowId,
          state: payload.state ?? {},
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,seat" },
      );
      if (error) throw error;
    },
  });

  const pending = new Set(
    (await meyPendingOps()).filter((op) => op.store === "seat-state").map((op) => op.rowId),
  );
  const { data: rows, error } = await client
    .from("meyavatar_seat_state")
    .select("seat,state,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  for (const row of (rows ?? []) as { seat: string; state: Record<string, unknown>; updated_at: string }[]) {
    if (pending.has(row.seat)) continue;
    const local = await meyDbGet<MeySeatStateRow>("seat-state", row.seat);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("seat-state", { id: row.seat, state: row.state, updated_at: row.updated_at });
    }
  }
  return result;
}
