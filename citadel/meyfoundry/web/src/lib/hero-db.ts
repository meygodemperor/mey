import type { CharacterState } from "./character-types";

/**
 * Offline-first hero saving (IndexedDB, modelled on meychess chess-db).
 * v1 is device-local only — no Supabase, no accounts.
 */

export interface HeroRecord {
  id: string;
  name: string;
  character: CharacterState;
  updatedAt: number;
}

const DB_NAME = "meyfoundry";
const STORE = "heroes";
export const CURRENT_ID = "__current";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        t.oncomplete = () => db.close();
        t.onerror = () => db.close();
      }),
  );
}

export function listHeroes(): Promise<HeroRecord[]> {
  return tx("readonly", (s) => s.getAll() as unknown as IDBRequest<HeroRecord[]>).then(
    (rows) =>
      rows
        .filter((r) => r.id !== CURRENT_ID)
        .sort((a, b) => b.updatedAt - a.updatedAt),
  );
}

export function saveHero(record: HeroRecord): Promise<HeroRecord> {
  return tx("readwrite", (s) => s.put(record) as unknown as IDBRequest<HeroRecord>).then(
    () => record,
  );
}

export function deleteHero(id: string): Promise<void> {
  return tx("readwrite", (s) => s.delete(id) as unknown as IDBRequest<void>).then(() => {});
}

export function loadCurrent(): Promise<HeroRecord | undefined> {
  return tx("readonly", (s) => s.get(CURRENT_ID) as unknown as IDBRequest<HeroRecord | undefined>);
}

export function saveCurrent(character: CharacterState): Promise<void> {
  return saveHero({
    id: CURRENT_ID,
    name: character.name || "Untitled hero",
    character,
    updatedAt: Date.now(),
  }).then(() => {});
}

export function newHeroId(): string {
  return `hero-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffff).toString(36)}`;
}
