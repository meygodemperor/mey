/**
 * Minimal promise wrapper over IndexedDB — the only storage the sync engine
 * needs. Zero dependencies; one database (`MEY_PWA_DB`) with a store per
 * mirror table plus the shared outbox. Stores are created on first use via
 * a version bump. Always opens at the *current* version first — requesting a
 * hardcoded version below it throws VersionError.
 */
import { MEY_PWA_DB } from "./config";

function openAtVersion(version: number | undefined, create: string[]): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request =
      version === undefined ? indexedDB.open(MEY_PWA_DB) : indexedDB.open(MEY_PWA_DB, version);
    // Blocked only means "another tab still holds a connection" — give it a
    // grace window to yield (it closes on versionchange below) before failing.
    let blockedTimer: ReturnType<typeof setTimeout> | undefined;
    const settle = (fn: () => void) => {
      if (blockedTimer !== undefined) {
        clearTimeout(blockedTimer);
        blockedTimer = undefined;
      }
      fn();
    };
    request.onerror = () => settle(() => reject(request.error));
    request.onsuccess = () => {
      const db = request.result;
      // Never block another tab's upgrade — yield this connection at once.
      db.onversionchange = () => db.close();
      settle(() => resolve(db));
    };
    request.onblocked = () => {
      if (blockedTimer === undefined) {
        blockedTimer = setTimeout(
          () => reject(new Error(`mey-pwa: upgrade to v${version} blocked`)),
          3330,
        );
      }
    };
    request.onupgradeneeded = () => {
      for (const name of [...create, "outbox"]) {
        if (!request.result.objectStoreNames.contains(name)) {
          // Outbox rows arrive without keys — auto-generate `id` inline so
          // getAll results stay deletable.
          request.result.createObjectStore(name, { keyPath: "id", autoIncrement: true });
        }
      }
    };
  });
}

async function withStore<T>(name: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => Promise<T>): Promise<T> {
  // A concurrent tab can bump the version between our open and our upgrade —
  // that surfaces as VersionError, so retry from the new current version.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      let db = await openAtVersion(undefined, []);
      if (!db.objectStoreNames.contains(name)) {
        const next = db.version + 1;
        db.close();
        db = await openAtVersion(next, [name]);
      }
      try {
        return await fn(db.transaction(name, mode).objectStore(name));
      } finally {
        db.close();
      }
    } catch (err) {
      const blocked =
        err instanceof Error && err.message.startsWith("mey-pwa: upgrade to v");
      // InvalidStateError ("The database connection is closing") is the
        // concurrent-writer race: another store's version bump closed our
        // connection mid-transaction. A fresh open resolves it — same as
        // VersionError.
      const retryable =
        blocked ||
        (err instanceof DOMException &&
          (err.name === "VersionError" || err.name === "InvalidStateError" || err.name === "NotFoundError"));
      if (retryable && attempt < 2) {
        continue;
      }
      throw err;
    }
  }
  throw new Error(`mey-pwa: could not open store "${name}"`);
}

export function meyDbPut(storeName: string, value: Record<string, unknown>): Promise<void> {
  return withStore(storeName, "readwrite", (s) =>
    new Promise<void>((resolve, reject) => {
      const request = s.put(value);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    }),
  );
}

export function meyDbGet<T>(storeName: string, id: IDBValidKey): Promise<T | null> {
  return withStore(storeName, "readonly", (s) =>
    new Promise<T | null>((resolve, reject) => {
      const request = s.get(id);
      request.onsuccess = () => resolve((request.result as T) ?? null);
      request.onerror = () => reject(request.error);
    }),
  );
}

export function meyDbAll<T>(storeName: string): Promise<T[]> {
  return withStore(storeName, "readonly", (s) =>
    new Promise<T[]>((resolve, reject) => {
      const request = s.getAll();
      request.onsuccess = () => resolve((request.result as T[]) ?? []);
      request.onerror = () => reject(request.error);
    }),
  );
}

export function meyDbDelete(storeName: string, id: IDBValidKey): Promise<void> {
  return withStore(storeName, "readwrite", (s) =>
    new Promise<void>((resolve, reject) => {
      const request = s.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    }),
  );
}
