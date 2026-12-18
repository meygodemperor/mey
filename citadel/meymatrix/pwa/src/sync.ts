/**
 * Offline-first sync — IndexedDB is the source of truth the UI reads;
 * Supabase is the backend it converges with. Apps declare a store per table
 * via `createMeySyncedStore`; the kit handles mirroring, the op outbox and
 * every flush trigger (online, foreground, interval, worker sync message).
 */
import {
  MEY_DEV_BOOT_DELAY_MS,
  MEY_DEV_FLUSH_WRITE_DELAY_MS,
  MEY_FLUSH_HIDE_TIMEOUT_MS,
  MEY_FLUSH_INTERVAL_MS,
  MEY_FLUSH_MAX_INTERVAL_MS,
  MEY_FLUSH_MESSAGE,
  MEY_FLUSH_WRITE_DELAY_MS,
  MEY_MAX_ATTEMPTS,
  MEY_SYNC_TAG,
  meyIsDevTier,
} from "./config";
import {
  meyDbAll as dbAll,
  meyDbDelete as dbDelete,
  meyDbGet as dbGet,
  meyDbPut as dbPut,
} from "./db";

export type MeySyncOpKind = "upsert" | "remove";

export interface MeySyncOp<TPayload = Record<string, unknown>> {
  id?: number;
  /** Mirror store name — the app's table alias, e.g. "seat-state". */
  store: string;
  op: MeySyncOpKind;
  rowId: string;
  /** Full row for upserts; absent for removes. Apps may type it via
   *  `MeySyncOp<MyRow>` / `meyFlushOutbox<MyRow>` and read payload fields
   *  without a cast in their push handler (round 15). */
  payload?: TPayload;
  updatedAt: string;
  attempts: number;
  lastError: string | null;
}

export interface MeyFlushResult {
  pushed: number;
  failed: number;
  errors: string[];
  /** Rows merged from pullStore this flush (absent on older results). */
  pulled?: number;
  /** Ops dead-lettered this flush (refused by the server, or retries exhausted). */
  deadLettered?: number;
  /** Ops currently parked in the dead-letter store for this handler's
   *  stores after the flush — the honest count a UI should show (and
   *  replay via meyReplayDeadLetters once the cause is fixed). */
  deadLetteredTotal?: number;
}

/** A refused op parked outside the outbox — replay it (meyReplayDeadLetters) once the cause is fixed; never badge it pending forever. */
export interface MeyDeadLetterOp<TPayload = Record<string, unknown>> extends MeySyncOp<TPayload> {
  deadLetteredAt: string;
}

const OUTBOX = "outbox";
export const MEY_DEAD_LETTER_STORE = "dead-letter";

/**
 * Offline queue law: an op may only be (re)queued on a NETWORK failure —
 * a TypeError from fetch, an AbortError/timeout, a 5xx, or
 * `navigator.onLine === false` at catch time. A refusal the server
 * actually answered (4xx, a Postgrest error code, a validation throw)
 * is never a queueing reason: retrying it badges the UI "pending"
 * forever for a write that will never land. Refusals dead-letter.
 */
export function meyIsNetworkFailure(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (err instanceof TypeError) return true;
  if (err && typeof err === "object") {
    const e = err as { name?: unknown; status?: unknown; statusCode?: unknown; code?: unknown };
    if (e.name === "AbortError") return true;
    const status = typeof e.status === "number" ? e.status : typeof e.statusCode === "number" ? e.statusCode : null;
    if (status !== null) return status >= 500;
    // Answered by the server (Postgrest/Fetch error shape with a code):
    // a refusal, not a network failure — dead-letter, don't requeue.
    if (typeof e.code === "string" && e.code) return false;
  }
  return false;
}

async function meyDeadLetter(op: MeySyncOp, message: string): Promise<void> {
  const { id: _dropped, ...rest } = op;
  await meyDbPut(MEY_DEAD_LETTER_STORE, {
    ...rest,
    attempts: op.attempts + 1,
    lastError: message,
    deadLetteredAt: new Date().toISOString(),
  } as Record<string, unknown>);
}

/** Dead-lettered ops, oldest first — surface the count honestly in UI instead of a perpetual pending badge. */
export async function meyDeadLetterOps<TPayload = Record<string, unknown>>(): Promise<MeyDeadLetterOp<TPayload>[]> {
  const ops = await meyDbAll<MeyDeadLetterOp<TPayload>>(MEY_DEAD_LETTER_STORE);
  return ops.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

/**
 * Re-queue dead letters for the next flush — call only after the refusal
 * cause is fixed (policy, payload, account). Returns how many were
 * re-queued; a replay that refuses again dead-letters again, visibly.
 */
export async function meyReplayDeadLetters(): Promise<number> {
  const dead = await meyDeadLetterOps();
  for (const op of dead) {
    if (op.id !== undefined) await meyDbDelete(MEY_DEAD_LETTER_STORE, op.id);
    await meyEnqueueOp({
      store: op.store,
      op: op.op,
      rowId: op.rowId,
      ...(op.payload !== undefined ? { payload: op.payload } : {}),
      updatedAt: op.updatedAt,
    });
  }
  return dead.length;
}

/**
 * Every op that has not landed server-side: outbox-pending PLUS
 * dead-lettered (refused). Pull sweeps MUST treat both as pending —
 * checking the outbox alone deletes the local row of a refused write
 * (2026-12-18 incident: a schema-wide grant revoke dead-lettered
 * board marks, then the app's own sweep deleted them locally).
 */
export async function meyUnconvergedOps<TPayload = Record<string, unknown>>(
  store?: string,
): Promise<MeySyncOp<TPayload>[]> {
  const pending = (await meyPendingOps<TPayload>()).filter((op) => !store || op.store === store);
  let dead: MeyDeadLetterOp<TPayload>[] = [];
  try {
    dead = (await meyDeadLetterOps<TPayload>()).filter((op) => !store || op.store === store);
  } catch {
    // Dead-letter store unreadable — outbox state still guards sweeps.
  }
  return [...pending, ...dead];
}

/** RowIds with unconverged writes — the set a pull sweep must never delete/overwrite. */
export async function meyUnconvergedRowIds(store?: string): Promise<Set<string>> {
  const ops = await meyUnconvergedOps(store);
  return new Set(ops.map((op) => op.rowId));
}

/** True when the store (or any store) still has writes that have not landed. */
export async function meyHasUnconvergedOps(store?: string): Promise<boolean> {
  return (await meyUnconvergedRowIds(store)).size > 0;
}

/** Append an op; coalesce with an older pending op for the same row. */
export async function meyEnqueueOp<TPayload = Record<string, unknown>>(
  op: Omit<MeySyncOp<TPayload>, "id" | "attempts" | "lastError">,
): Promise<void> {
  const pending = await meyDbAll<MeySyncOp<TPayload>>(OUTBOX);
  const older = pending.find((p) => p.store === op.store && p.rowId === op.rowId);
  if (older?.id !== undefined) await meyDbDelete(OUTBOX, older.id);
  // A fresh write supersedes a dead-lettered refusal for the same row:
  // replaying the stale refused payload later would resurrect old state.
  try {
    for (const dead of await meyDbAll<MeyDeadLetterOp<TPayload>>(MEY_DEAD_LETTER_STORE)) {
      if (dead.store === op.store && dead.rowId === op.rowId && dead.id !== undefined) {
        await meyDbDelete(MEY_DEAD_LETTER_STORE, dead.id);
      }
    }
  } catch {
    // Dead-letter store unreadable — enqueue still proceeds.
  }
  await meyDbPut(OUTBOX, { ...op, attempts: 0, lastError: null } as Record<string, unknown>);
}

export async function meyPendingOps<TPayload = Record<string, unknown>>(): Promise<MeySyncOp<TPayload>[]> {
  const ops = await meyDbAll<MeySyncOp<TPayload>>(OUTBOX);
  return ops.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

export const meyDbAll = dbAll;
export const meyDbGet = dbGet;

/**
 * Direct mirror write that also patches the read-through cache, so flush
 * pulls (which bypass the store) never leave mounted views stale. Only
 * touches stores with a live snapshot; anything else loads on next prime.
 */
export async function meyDbPut(storeName: string, value: Record<string, unknown>): Promise<void> {
  await dbPut(storeName, value);
  const id = (value as { id?: unknown }).id;
  if (typeof id === "string") cacheUpsert(storeName, value as { id: string });
}

/** Direct mirror delete — cache-patched like `meyDbPut`. */
export async function meyDbDelete(storeName: string, id: IDBValidKey): Promise<void> {
  await dbDelete(storeName, id);
  if (typeof id === "string") cacheRemove(storeName, id);
}
/**
 * Human text for a caught sync failure. PostgrestError and DOMException are
 * not `Error` instances, so a bare `instanceof` check masked every backend
 * rejection (e.g. a 403 permission denied) behind a generic "Sync failed." —
 * explicitly surfacing code/message/name keeps the dev warning actionable.
 */
export function meySyncErrorText(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object") {
    const e = err as { name?: unknown; message?: unknown; code?: unknown };
    if (typeof e.message === "string" && e.message) {
      return typeof e.code === "string" && e.code ? `${e.code}: ${e.message}` : e.message;
    }
    if (typeof e.name === "string" && e.name) return e.name;
  }
  return "Sync failed.";
}

export interface MeyPushHandler<TPayload = Record<string, unknown>> {
  /** Stores this handler owns — foreign ops are left queued, never deleted. */
  stores: string[];
  pushOp: (op: MeySyncOp<TPayload>) => Promise<void>;
  pullStore?: (store: string) => Promise<Record<string, unknown>[]>;
}

/**
 * Push every queued op through the app's handler, oldest first. A throwing
 * op stays queued with its error until `MEY_MAX_ATTEMPTS`, then drops so one
 * poisoned row can't wedge the queue. Pull refreshes mirrors after pushing.
 */
export async function meyFlushOutbox<TPayload = Record<string, unknown>>(
  handler: MeyPushHandler<TPayload>,
): Promise<MeyFlushResult> {
  const result: MeyFlushResult = { pushed: 0, failed: 0, errors: [] };
  const owned = new Set(handler.stores);
  for (const op of await meyPendingOps()) {
    // Foreign stores belong to another flush — touching them deletes work
    // that was never sent.
    if (!owned.has(op.store)) continue;
    try {
      // Outbox rows were enqueued with the caller's payload shape; the
      // store is untyped (IndexedDB), so the cast is kit-internal only.
      await handler.pushOp(op as unknown as MeySyncOp<TPayload>);
      if (op.id !== undefined) await meyDbDelete(OUTBOX, op.id);
      result.pushed += 1;
    } catch (err) {
      const message = meySyncErrorText(err);
      result.failed += 1;
      result.errors.push(message);
      if (op.id === undefined) continue;
      if (!meyIsNetworkFailure(err)) {
        // Offline queue law: the server REFUSED this op (4xx/Postgrest/
        // validation). Retrying never lands it — dead-letter it so the
        // UI stops badging it pending; replay after fixing the cause.
        await meyDeadLetter(op, message);
        await meyDbDelete(OUTBOX, op.id);
        result.deadLettered = (result.deadLettered ?? 0) + 1;
      } else if (op.attempts + 1 >= MEY_MAX_ATTEMPTS) {
        // Network retries exhausted — dead-letter visibly, never drop silently.
        await meyDeadLetter(op, message);
        await meyDbDelete(OUTBOX, op.id);
        result.deadLettered = (result.deadLettered ?? 0) + 1;
      } else {
        await meyDbPut(OUTBOX, { ...op, attempts: op.attempts + 1, lastError: message });
      }
    }
  }
  // Pull phase: refresh mirrors from the server. Rows with still-pending
  // local ops are never overwritten (the queued push wins), and older
  // server rows never clobber newer local ones — the exact merge every app
  // used to hand-roll around this call.
  if (handler.pullStore) {
    const pendingByStore = new Map<string, Set<string>>();
    // Pending ∪ dead-lettered: a refused write's local row must never be
    // overwritten/deleted by the pull just because its op left the outbox.
    for (const op of await meyUnconvergedOps()) {
      if (!owned.has(op.store)) continue;
      const set = pendingByStore.get(op.store) ?? new Set<string>();
      set.add(op.rowId);
      pendingByStore.set(op.store, set);
    }
    let pulled = 0;
    for (const store of handler.stores) {
      try {
        const rows = await handler.pullStore(store);
        const pending = pendingByStore.get(store) ?? new Set<string>();
        for (const row of rows) {
          const id = row.id;
          if (typeof id !== "string" || pending.has(id)) continue;
          const local = await meyDbGet<Record<string, unknown>>(store, id);
          const serverAt = row.updated_at;
          const localAt = local?.updated_at;
          if (!local || typeof serverAt !== "string" || typeof localAt !== "string" || serverAt >= localAt) {
            await meyDbPut(store, row);
            pulled += 1;
          }
        }
      } catch (err) {
        result.failed += 1;
        result.errors.push(meySyncErrorText(err));
      }
    }
    result.pulled = pulled;
  }
  try {
    const dead = await meyDeadLetterOps();
    result.deadLetteredTotal = dead.filter((op) => owned.has(op.store)).length;
  } catch {
    result.deadLetteredTotal = 0;
  }
  return result;
}

export interface MeySyncedStore<Row extends { id: string; updated_at: string }> {
  store: string;
  read(id: string): Promise<Row | null>;
  readAll(): Promise<Row[]>;
  /** Write locally now, converge with Supabase on flush. */
  write(row: Row): Promise<void>;
  /** Delete locally now, converge with Supabase on flush. */
  remove(id: string): Promise<void>;
  /** Replace the mirror with server rows (after pull). */
  replaceAll(rows: Row[]): Promise<void>;
  /**
   * Live subscription — fires after every cache move (prime, write, remove,
   * replace, flush-pull patch, reset). Backs `useMeyStoreRows`.
   */
  subscribe(listener: () => void): () => void;
  /**
   * Synchronous snapshot for first render: the cached rows, or `null` when
   * the mirror hasn't loaded yet (loading — never render defaults as data).
   */
  getSnapshot(): Row[] | null;
  /** Cached single row: the row, `null` when absent, `undefined` when loading. */
  getCached(id: string): Row | null | undefined;
  /** Ensure the mirror is loaded; resolves to a copy of the rows. */
  prime(): Promise<Row[]>;
  /** Drop the snapshot (sign-out / account switch). Next read reloads. */
  reset(): void;
}

interface MeyStoreCacheEntry<Row> {
  rows: Row[] | null;
  inflight: Promise<Row[]> | null;
  listeners: Set<() => void>;
}

const meyStoreCaches = new Map<string, MeyStoreCacheEntry<{ id: string }>>();

function meyCacheEntry<Row extends { id: string }>(store: string): MeyStoreCacheEntry<Row> {
  let entry = meyStoreCaches.get(store) as MeyStoreCacheEntry<Row> | undefined;
  if (!entry) {
    entry = { rows: null, inflight: null, listeners: new Set() };
    meyStoreCaches.set(store, entry as MeyStoreCacheEntry<{ id: string }>);
  }
  return entry;
}

function notifyMeyStore(store: string): void {
  const entry = meyStoreCaches.get(store);
  if (!entry) return;
  for (const listener of [...entry.listeners]) {
    try {
      listener();
    } catch {
      // A throwing subscriber must never wedge the store.
    }
  }
}

/** Patch one row into a live snapshot; no-op until the store has loaded. */
function cacheUpsert(store: string, row: { id: string }): void {
  const entry = meyStoreCaches.get(store);
  if (!entry || entry.rows === null) return;
  const rows = entry.rows as { id: string }[];
  const idx = rows.findIndex((r) => r.id === row.id);
  entry.rows = (idx === -1 ? [...rows, { ...row }] : rows.map((r) => (r.id === row.id ? { ...row } : r))) as {
    id: string;
  }[];
  notifyMeyStore(store);
}

/** Drop one row from a live snapshot; no-op until the store has loaded. */
function cacheRemove(store: string, id: string): void {
  const entry = meyStoreCaches.get(store);
  if (!entry || entry.rows === null) return;
  const rows = entry.rows as { id: string }[];
  if (!rows.some((r) => r.id === id)) return;
  entry.rows = rows.filter((r) => r.id !== id) as { id: string }[];
  notifyMeyStore(store);
}

/** Subscribe to cache moves for any store by name (hook plumbing). */
export function subscribeMeyStore(store: string, listener: () => void): () => void {
  const entry = meyCacheEntry(store);
  entry.listeners.add(listener);
  return () => {
    entry.listeners.delete(listener);
  };
}

/** Synchronous snapshot for any store by name — `null` while loading. */
export function getMeyStoreSnapshot<Row extends { id: string }>(store: string): Row[] | null {
  return (meyCacheEntry<Row>(store).rows ?? null) as Row[] | null;
}

/** Drop snapshots — one store, or all when switching accounts. */
export function resetMeyStoreCache(store?: string): void {
  if (store !== undefined) {
    const entry = meyStoreCaches.get(store);
    if (entry) {
      entry.rows = null;
      entry.inflight = null;
    }
    notifyMeyStore(store);
    return;
  }
  for (const [name, entry] of meyStoreCaches) {
    entry.rows = null;
    entry.inflight = null;
    notifyMeyStore(name);
  }
}

/** Backfill the snapshot from IndexedDB; concurrent callers share one open. */
async function primeMeyStore<Row extends { id: string; updated_at: string }>(store: string): Promise<Row[]> {
  const entry = meyCacheEntry<Row>(store);
  if (entry.rows !== null) return [...entry.rows];
  if (entry.inflight) return entry.inflight.then((rows) => [...rows]);
  if (typeof indexedDB === "undefined") return [];
  const load: Promise<Row[]> = dbAll<Row>(store).then(
    (rows) => {
      entry.rows = [...rows];
      entry.inflight = null;
      notifyMeyStore(store);
      return entry.rows;
    },
    (err) => {
      entry.inflight = null;
      throw err;
    },
  );
  entry.inflight = load;
  return load.then((rows) => [...rows]);
}

/**
 * A local-first mirror of one Supabase table. The app owns the row shape and
 * the push/pull mapping; the kit owns durability and ordering.
 *
 * Reads are read-through cached: once primed, `read`/`readAll` resolve from
 * the in-memory snapshot with no IndexedDB open, so remounts paint stored
 * rows on first render instead of flashing defaults. Flush pulls that write
 * via `meyDbPut`/`meyDbDelete` patch the snapshot automatically.
 */
export function createMeySyncedStore<Row extends { id: string; updated_at: string }>(
  store: string,
): MeySyncedStore<Row> {
  const entry = () => meyCacheEntry<Row>(store);
  const prime = () => primeMeyStore<Row>(store);
  return {
    store,
    async read(id) {
      const snap = entry().rows;
      if (snap !== null) return (snap.find((r) => r.id === id) ?? null) as Row | null;
      const rows = await prime();
      return rows.find((r) => r.id === id) ?? null;
    },
    async readAll() {
      return prime();
    },
    async write(row) {
      await dbPut(store, { ...row });
      await meyEnqueueOp<Row>({
        store,
        op: "upsert",
        rowId: row.id,
        payload: { ...row },
        updatedAt: row.updated_at,
      });
      cacheUpsert(store, { ...row });
      // Push soon, not next interval — a change followed by app-close lands.
      scheduleMeyFlush();
    },
    async remove(id) {
      await dbDelete(store, id);
      await meyEnqueueOp({ store, op: "remove", rowId: id, updatedAt: new Date().toISOString() });
      cacheRemove(store, id);
      scheduleMeyFlush();
    },
    async replaceAll(rows) {
      const seen = new Set<string>();
      for (const row of rows) {
        seen.add(row.id);
        await dbPut(store, { ...row });
      }
      for (const local of await dbAll<Row>(store)) {
        if (!seen.has(local.id)) await dbDelete(store, local.id);
      }
      entry().rows = rows.map((r) => ({ ...r }));
      entry().inflight = null;
      notifyMeyStore(store);
    },
    subscribe: (listener) => subscribeMeyStore(store, listener),
    getSnapshot: () => entry().rows,
    getCached(id) {
      const snap = entry().rows;
      if (snap === null) return undefined;
      return (snap.find((r) => r.id === id) ?? null) as Row | null;
    },
    prime,
    reset: () => resetMeyStoreCache(store),
  };
}

export type MeyFlushFn = () => Promise<MeyFlushResult>;
let flushFn: MeyFlushFn | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushScheduled = false;
/** Dev-tier boot kick queued at idle — coalesces mount/online kicks. */
let kickIdleQueued = false;
/** Named trigger listeners — removed by `unregisterMeyFlush` so HMR
 *  remounts and teardown never accumulate duplicate handlers. */
let flushOnOnline: (() => void) | null = null;
let flushOnVisibility: (() => void) | null = null;
let flushOnPagehide: (() => void) | null = null;
let flushOnSwMessage: ((event: MessageEvent) => void) | null = null;
/** Boot dead-letter replay runs once per page load (see registerMeyFlush). */
let bootDeadLetterReplayDone = false;

/** Run boot work at idle (requestIdleCallback where available, else a
 *  capped timeout) — first paint and route compilation stay ahead of
 *  flush work on cold dev-tier nodes. Client-only; callers guard SSR. */
function meyBootIdle(fn: () => void): void {
  const ric = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (ric) ric.call(window, fn, { timeout: MEY_DEV_BOOT_DELAY_MS });
  else setTimeout(fn, MEY_DEV_BOOT_DELAY_MS);
}
/** A flush currently on the wire — overlapping runs would double-push ops. */
let flushInFlight: Promise<MeyFlushResult> | null = null;
/** A kick that landed mid-flush — re-run once the wire clears. */
let flushDirty = false;
/** Coalescing timer for write-triggered flushes (bursts share one push). */
let writeTimer: ReturnType<typeof setTimeout> | null = null;
/** A local write happened since the last flush — reset the backoff. */
let writeHappened = false;
/** Current idle delay — grows while flushes find nothing to do. */
let flushDelayMs = MEY_FLUSH_INTERVAL_MS;
/**
 * Register the app's flush (push + pull over its stores) and arm every
 * trigger: back online, tab foregrounded, app hidden/closed (last chance),
 * a coalesced push shortly after every local write, and a polling interval
 * for platforms without Background Sync. Idempotent.
 */
export function registerMeyFlush(fn: MeyFlushFn): void {
  if (typeof window === "undefined") return;
  flushFn = fn;
  if (flushScheduled) return;
  flushScheduled = true;

  const devTier = meyIsDevTier();
  // Dev tier polls at the idle ceiling and boots late: a cold `next dev`
  // on a Pi should spend its first seconds compiling routes, not flushing.
  const delayFloor = () => (meyIsDevTier() ? MEY_FLUSH_MAX_INTERVAL_MS : MEY_FLUSH_INTERVAL_MS);
  const arm = (firstDelay?: number) => {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(async () => {
      flushTimer = null;
      // Self-heal once per page load: dead letters from a past refusal
      // (e.g. a revoked-grant incident) replay before the first flush,
      // so fixing the cause + redeploy converges devices on next open
      // with no app-side replay wiring. Still-refused ops dead-letter
      // again, visibly, in this same run.
      if (!bootDeadLetterReplayDone) {
        bootDeadLetterReplayDone = true;
        await meyReplayDeadLetters().catch(() => 0);
      }
      const result = await runMeyFlush();
      // Quiet flushes back the polling off (writes reset it below);
      // busy or failing ones stay on the fast cadence.
      if (result && result.failed === 0 && result.pushed === 0 && !writeHappened) {
        flushDelayMs = Math.min(flushDelayMs * 2, MEY_FLUSH_MAX_INTERVAL_MS);
      } else {
        flushDelayMs = MEY_FLUSH_INTERVAL_MS;
      }
      writeHappened = false;
      if (flushScheduled) arm();
    }, firstDelay ?? Math.max(flushDelayMs, delayFloor()));
  };
  flushOnOnline = () => kickMeyFlush();
  flushOnVisibility = () => {
    if (document.visibilityState === "visible") kickMeyFlush();
  };
  // Best-effort last push — capped and fire-and-forget: a change made
  // seconds before close still lands when the round trip fits, whatever
  // misses stays queued for next open, and unload never waits on it.
  flushOnPagehide = () => kickMeyFlushOnHide();
  flushOnSwMessage = (event: MessageEvent) => {
    if (event.data === MEY_FLUSH_MESSAGE) kickMeyFlush();
  };
  window.addEventListener("online", flushOnOnline);
  document.addEventListener("visibilitychange", flushOnVisibility);
  window.addEventListener("pagehide", flushOnPagehide);
  navigator.serviceWorker?.addEventListener("message", flushOnSwMessage);
  arm(devTier ? MEY_DEV_BOOT_DELAY_MS : undefined);
  if (!devTier) void requestMeyBackgroundSync();
}

/** Last-chance flush at pagehide — hard-capped, never awaited, and never
 *  queued behind a live flush (no post-unload re-run). */
function kickMeyFlushOnHide(): void {
  if (!flushFn || flushInFlight) return;
  const run = runMeyFlush();
  void Promise.race([
    run,
    new Promise((resolve) => setTimeout(resolve, MEY_FLUSH_HIDE_TIMEOUT_MS)),
  ]);
}

/** Run one flush serially; concurrent kicks collapse into a follow-up run. */
async function runMeyFlush(): Promise<MeyFlushResult | null> {
  if (!flushFn) return null;
  if (flushInFlight) {
    flushDirty = true;
    return flushInFlight;
  }
  const run = flushFn().catch(
    (): MeyFlushResult => ({ pushed: 0, failed: 1, errors: ["flush threw"] }),
  );
  flushInFlight = run;
  try {
    return await run;
  } finally {
    flushInFlight = null;
    if (flushDirty) {
      flushDirty = false;
      // A kick landed mid-run — converge it now rather than next interval.
      void runMeyFlush();
    }
  }
}

/**
 * Fire the registered flush on demand — a mount kick, not a schedule.
 * Dev tier: deferred to idle (coalesced) so boot kicks never steal the
 * first paint; production runs immediately, exactly as before.
 */
export function kickMeyFlush(): void {
  if (typeof window !== "undefined" && meyIsDevTier()) {
    if (kickIdleQueued) return;
    kickIdleQueued = true;
    meyBootIdle(() => {
      kickIdleQueued = false;
      if (flushFn) void runMeyFlush();
    });
    return;
  }
  void runMeyFlush();
}

/**
 * Called after every local write. Coalesces bursts into one push ~a second
 * later (fast enough that closing the app moments after a change still
 * lands it), and resets the idle backoff so fresh activity polls fast.
 */
export function scheduleMeyFlush(): void {
  if (typeof window === "undefined") return;
  writeHappened = true;
  flushDelayMs = MEY_FLUSH_INTERVAL_MS;
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    kickMeyFlush();
  }, meyIsDevTier() ? MEY_DEV_FLUSH_WRITE_DELAY_MS : MEY_FLUSH_WRITE_DELAY_MS);
}

/** Ask the worker to wake us for a sync — Chrome-only; harmless elsewhere.
 *  No-op on the dev tier: no worker registers there, and awaiting
 *  `serviceWorker.ready` would pend for the page's whole lifetime. */
export async function requestMeyBackgroundSync(): Promise<void> {
  if (meyIsDevTier()) return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    const sync = (reg as ServiceWorkerRegistration & { sync?: { register: (t: string) => Promise<void> } }).sync;
    await sync?.register(MEY_SYNC_TAG);
  } catch {
    // Background Sync unsupported — online/visibility/interval cover it.
  }
}

export function unregisterMeyFlush(): void {
  if (flushTimer) clearTimeout(flushTimer);
  if (writeTimer) clearTimeout(writeTimer);
  flushTimer = null;
  writeTimer = null;
  if (typeof window !== "undefined") {
    if (flushOnOnline) window.removeEventListener("online", flushOnOnline);
    if (flushOnPagehide) window.removeEventListener("pagehide", flushOnPagehide);
    if (flushOnVisibility) document.removeEventListener("visibilitychange", flushOnVisibility);
    if (flushOnSwMessage) navigator.serviceWorker?.removeEventListener("message", flushOnSwMessage);
  }
  flushOnOnline = null;
  flushOnVisibility = null;
  flushOnPagehide = null;
  flushOnSwMessage = null;
  kickIdleQueued = false;
  bootDeadLetterReplayDone = false;
  flushScheduled = false;
  flushFn = null;
  flushInFlight = null;
  flushDirty = false;
  writeHappened = false;
  flushDelayMs = MEY_FLUSH_INTERVAL_MS;
}
