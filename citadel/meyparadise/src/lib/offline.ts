/**
 * MeyParadise offline-first layer.
 *
 * UI truth for signed-in actions lives in IndexedDB first: user-logged
 * readings and task ticks are written to outbox stores before any
 * network call, then POSTed to route handlers which stamp identity,
 * evaluate routines and mirror state. The flush (registered in
 * MeyPwaMount) drains the outbox on reconnect; reading ops carry a
 * client_op_id the server dedupes on, so a retry can never
 * double-fire a routine. Server props also mirror into the same
 * stores (MirrorSync) so an offline launch shows the last-known
 * readings and tasks.
 */
import {
  createMeySyncedStore,
  meyDbPut,
  kickMeyFlush,
  meyFlushOutbox,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface ReadingOp {
  id: string; // == client_op_id
  updated_at: string;
  device_id: string;
  value: number;
  note: string;
}

export interface TaskOp {
  id: string; // == task id
  updated_at: string;
  done: boolean;
}

export const readingStore = createMeySyncedStore<ReadingOp>("meyparadise-readings");
export const taskStore = createMeySyncedStore<TaskOp>("meyparadise-tasks");

const MIRROR_STORE = "meyparadise-mirror";

export async function mirrorRow(row: Record<string, unknown>): Promise<void> {
  try {
    await meyDbPut(MIRROR_STORE, row);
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

async function patchJson(path: string, body: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(path, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Log a reading offline-first: outbox write, then attempt the post. */
export async function enqueueReading(op: ReadingOp): Promise<boolean> {
  await readingStore.write(op);
  kickMeyFlush();
  return postJson("/api/readings", {
    deviceId: op.device_id,
    value: op.value,
    note: op.note,
    client_op_id: op.id,
  });
}

/** Tick a task offline-first: outbox write, then attempt the patch. */
export async function enqueueTaskToggle(op: TaskOp): Promise<boolean> {
  await taskStore.write(op);
  kickMeyFlush();
  return patchJson("/api/tasks", { id: op.id, done: op.done });
}

export function newOpId(): string {
  return crypto.randomUUID();
}

/** Outbox flush registered in MeyPwaMount: readings replay through the
 * same route handler (routine evaluation included), task ticks patch. */
export async function flushMeyParadise(): Promise<MeyFlushResult> {
  return meyFlushOutbox({
    stores: ["meyparadise-readings", "meyparadise-tasks"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      if (op.store === "meyparadise-readings") {
        const p = op.payload as unknown as ReadingOp;
        const ok = await postJson("/api/readings", {
          deviceId: p.device_id,
          value: p.value,
          note: p.note,
          client_op_id: p.id,
        });
        if (!ok) throw new Error("reading sync failed");
      } else if (op.store === "meyparadise-tasks") {
        const p = op.payload as unknown as TaskOp;
        const ok = await patchJson("/api/tasks", { id: p.id, done: p.done });
        if (!ok) throw new Error("task sync failed");
      }
    },
  });
}
