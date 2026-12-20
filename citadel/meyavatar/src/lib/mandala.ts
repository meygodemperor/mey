/**
 * Enlighten mandalas — local-first mirror of `meyavatar_mandalas`. The
 * IndexedDB mirror is what the pages render; `flushMeyMandalas` converges it
 * with Supabase, oldest op first, last-writer-wins per row. Server rows only
 * replace local rows that have nothing pending.
 *
 * A mandala is a title, a type — sun or lightning axial (MeyAxial, seven
 * eyes) or the way gateway (MeyGateway, twelve eyes) — and one custom
 * bottom-tag word per seated eye. Newest first.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MeyGatewayElement } from "@meymatrix/ui";
import { AXIAL_ORIGINS, GATEWAY_ORDER } from "@meymatrix/ui";
import {
  createMeySyncedStore,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  meyPendingOps,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import { randomUUID } from "./id";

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
  return `m-${randomUUID()}`;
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

/** Rename a mandala; a blank title keeps the existing name. */
export async function setMeyMandalaTitle(id: string, title: string): Promise<void> {
  const existing = await mandalaStore.read(id);
  if (!existing) return;
  const trimmed = title.trim();
  if (!trimmed || trimmed === existing.title) return;
  await mandalaStore.write({ ...existing, title: trimmed, updated_at: nowIso() });
  notifyMandalaChanged();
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

/**
 * Promote a sun/lightning axial to the way gateway. Seated words carry
 * over — every axial seat is a gateway eye, so each word lands on the
 * same eye of the twelve. Already-way mandalas are untouched.
 */
export async function upgradeMeyMandalaToWay(id: string): Promise<void> {
  const existing = await mandalaStore.read(id);
  if (!existing || existing.type === "way") return;
  await mandalaStore.write({ ...existing, type: "way", updated_at: nowIso() });
  notifyMandalaChanged();
}

/**
 * Exchange two eyes' words — the eyes stay seated, only the words move.
 * Either side may be empty: the word moves over and the other side clears.
 */
export async function swapMeyMandalaWords(
  id: string,
  a: MeyGatewayElement,
  b: MeyGatewayElement,
): Promise<void> {
  if (a === b) return;
  const existing = await mandalaStore.read(id);
  if (!existing) return;
  const words = { ...existing.words };
  const wordA = words[a];
  const wordB = words[b];
  if (wordB !== undefined) words[a] = wordB;
  else delete words[a];
  if (wordA !== undefined) words[b] = wordA;
  else delete words[b];
  await mandalaStore.write({ ...existing, words, updated_at: nowIso() });
  notifyMandalaChanged();
}

export async function deleteMeyMandala(id: string): Promise<void> {
  if (!(await mandalaStore.read(id))) return;
  await mandalaStore.remove(id);
  notifyMandalaChanged();
}

export async function flushMeyMandalas(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["mandala"],
    async pushOp(op) {
      if (op.store !== "mandala") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_mandalas")
          .delete()
          .eq("user_id", user.id)
          .eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyMandalaRow>;
      const { error } = await client.from("meyavatar_mandalas").upsert(
        {
          user_id: user.id,
          id: op.rowId,
          title: payload.title ?? "",
          type: payload.type ?? "sun",
          words: payload.words ?? {},
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,id" },
      );
      if (error) throw error;
    },
  });

  const pending = new Set(
    (await meyPendingOps()).filter((op) => op.store === "mandala").map((op) => op.rowId),
  );
  const { data: rows, error } = await client
    .from("meyavatar_mandalas")
    .select("id,title,type,words,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  for (const row of (rows ?? []) as Array<{
    id: string;
    title: string;
    type: MeyMandalaType;
    words: Partial<Record<MeyGatewayElement, string>>;
    updated_at: string;
  }>) {
    if (pending.has(row.id)) continue;
    const local = await meyDbGet<MeyMandalaRow>("mandala", row.id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("mandala", { ...row });
    }
  }
  return result;
}
