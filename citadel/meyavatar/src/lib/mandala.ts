/**
 * Enlighten mandalas — local-first mirror of the future `meyavatar_mandalas`
 * table. Frontend only for now: writes land in the IndexedDB mirror and queue
 * in the sync outbox (coalesced per row, pushed by nothing yet); the backend
 * phase adds the flush mapping and these rows converge unchanged.
 *
 * A mandala is a title, a type — sun or lightning axial (MeyAxial, seven
 * eyes) or the way gateway (MeyGateway, twelve eyes) — and one custom
 * bottom-tag word per seated eye. Newest first. "Crowns", the way mandala,
 * seeds once so the shelf is never empty on first visit.
 */
import type { MeyGatewayElement } from "@meymatrix/ui";
import { AXIAL_ORIGINS, GATEWAY_ORDER } from "@meymatrix/ui";
import { createMeySyncedStore } from "@meymatrix/pwa/sync";

export type MeyMandalaType = "sun" | "lightning" | "way";

export interface MeyMandalaRow {
  id: string;
  updated_at: string;
  title: string;
  type: MeyMandalaType;
  words: Partial<Record<MeyGatewayElement, string>>;
}

const mandalaStore = createMeySyncedStore<MeyMandalaRow>("mandala");

/** Live mirror — backs `useMeyStoreRows` so the shelf paints stored mandalas on first render. */
export const meyMandalaStore = mandalaStore;

/** Fired after any mandala write so live views refresh. */
export const MEY_MANDALA_EVENT = "meymandalachange";

function notifyMandalaChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MEY_MANDALA_EVENT));
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(): string {
  return `m-${crypto.randomUUID()}`;
}

/** The eyes a mandala seats, in mandala order — way seats all twelve, the axials seven. */
export function mandalaEyes(type: MeyMandalaType): MeyGatewayElement[] {
  if (type === "way") return [...GATEWAY_ORDER];
  // Every axial seat is a gateway eye; the slot record just types them wider.
  return Object.values(AXIAL_ORIGINS[type]) as MeyGatewayElement[];
}

/** The eye that stands for each mandala type — the axials seat their origin,
 * the way gateway seats its wheel. */
export const MANDALA_TYPE_EYE: Record<MeyMandalaType, MeyGatewayElement> = {
  sun: "sun",
  lightning: "lightning",
  way: "wheel",
};

export async function readMeyMandala(id: string): Promise<MeyMandalaRow | null> {
  return mandalaStore.read(id);
}

export async function createMeyMandala(input: {
  title: string;
  type: MeyMandalaType;
}): Promise<MeyMandalaRow> {
  const row: MeyMandalaRow = {
    id: newId(),
    updated_at: nowIso(),
    title: input.title.trim() || "Untitled",
    type: input.type,
    words: {},
  };
  await mandalaStore.write(row);
  notifyMandalaChanged();
  return row;
}

/** Set one eye's bottom-tag word; an empty (or blank) word clears it. */
export async function setMeyMandalaWord(
  id: string,
  element: MeyGatewayElement,
  word: string,
): Promise<void> {
  const existing = await mandalaStore.read(id);
  if (!existing) return;
  const words = { ...existing.words };
  const trimmed = word.trim();
  if (trimmed) words[element] = trimmed;
  else delete words[element];
  await mandalaStore.write({ ...existing, words, updated_at: nowIso() });
  notifyMandalaChanged();
}

/* ------------------------------ Crowns seed ------------------------------ */

const SEED_ID = "m-crowns";
const SEED_FLAG = "mey-mandala-seed-v1";

/** The twelve Crowns words — the bottom tag per gateway eye. */
export const MEY_CROWNS_WORDS: Partial<Record<MeyGatewayElement, string>> = {
  sun: "Superhero",
  tree: "Guru",
  shadow: "Lord",
  fire: "Philosopher",
  earth: "Architect",
  abyss: "Dictator",
  lightning: "Professor",
  sky: "Emperor",
  air: "Visionary",
  water: "Philanthropist",
  cross: "Messiah",
  wheel: "Revolutionary",
};

/**
 * Seed Crowns once per browser. The localStorage flag runs before the store
 * check so a future delete is never undone by a reseed; the fixed id makes a
 * raced tab pair idempotent anyway (same put, same row).
 */
export async function ensureMeyMandalaSeed(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(SEED_FLAG)) return;
    localStorage.setItem(SEED_FLAG, "1");
  } catch {
    // Storage unavailable (private mode) — skip rather than reseed every visit.
    return;
  }
  if (await mandalaStore.read(SEED_ID)) return;
  await mandalaStore.write({
    id: SEED_ID,
    updated_at: nowIso(),
    title: "Crowns",
    type: "way",
    words: MEY_CROWNS_WORDS,
  });
  notifyMandalaChanged();
}
