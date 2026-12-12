/**
 * Enlighten journal — local-first mirror of `meyavatar_enlighten_journals`.
 * Each entry is a title, a day, an eye, and a markdown body (stored as a
 * plain markdown string; the rich editor is out for a rebuild). Newest
 * first. `flushMeyEnlightenJournals` converges it with Supabase, oldest op
 * first, last-writer-wins per row. Server rows only replace local rows that
 * have nothing pending.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MeyGatewayElement } from "@meymatrix/ui";
import { calendarFromIsoDay, formatCalendarShort } from "./calendar";
import { randomUUID } from "./id";
import {
  createMeySyncedStore,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  meyPendingOps,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import { meyToday } from "./transcend";

export interface MeyJournalRow {
  id: string;
  updated_at: string;
  title: string;
  day: string;
  eye: MeyGatewayElement;
  content: string;
}

const journalStore = createMeySyncedStore<MeyJournalRow>("journal");

/** Live mirror — backs `useMeyStoreRows` so the shelf paints stored entries on first render. */
export const meyJournalStore = journalStore;

/** Fired after any journal write so live views refresh. */
export const MEY_JOURNAL_EVENT = "meyjournalchange";

function notifyJournalChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MEY_JOURNAL_EVENT));
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(): string {
  return `j-${randomUUID()}`;
}

/** "2026-11-23" → SA calendar short form ("6 Bodhi"). Storage stays
 * Gregorian day keys; only the display speaks SA now. */
export function formatJournalDay(day: string): string {
  const cal = calendarFromIsoDay(day);
  return cal ? formatCalendarShort(cal) : day;
}

function byNewest(a: MeyJournalRow, b: MeyJournalRow): number {
  if (a.day !== b.day) return a.day < b.day ? 1 : -1;
  return a.updated_at < b.updated_at ? 1 : -1;
}

/** Newest-first ordering for the shelf. Pure — safe to share with views. */
export const byNewestJournal = byNewest;

export async function readMeyJournal(): Promise<MeyJournalRow[]> {
  return (await journalStore.readAll()).sort(byNewest);
}

export async function readMeyJournalEntry(id: string): Promise<MeyJournalRow | null> {
  return journalStore.read(id);
}

export async function createMeyJournalEntry(input: {
  title: string;
  eye: MeyGatewayElement;
  day: string;
  content: string;
}): Promise<MeyJournalRow> {
  const row: MeyJournalRow = {
    id: newId(),
    updated_at: nowIso(),
    title: input.title.trim() || "Untitled",
    day: /^\d{4}-\d{2}-\d{2}$/.test(input.day) ? input.day : meyToday(),
    eye: input.eye,
    content: input.content,
  };
  await journalStore.write(row);
  notifyJournalChanged();
  return row;
}

export async function updateMeyJournalEntry(
  id: string,
  patch: { title: string; eye: MeyGatewayElement; day: string; content: string },
): Promise<void> {
  const existing = await journalStore.read(id);
  if (!existing) return;
  await journalStore.write({
    ...existing,
    title: patch.title.trim() || "Untitled",
    eye: patch.eye,
    day: /^\d{4}-\d{2}-\d{2}$/.test(patch.day) ? patch.day : existing.day,
    content: patch.content,
    updated_at: nowIso(),
  });
  notifyJournalChanged();
}

export async function deleteMeyJournalEntry(id: string): Promise<void> {
  if (!(await journalStore.read(id))) return;
  await journalStore.remove(id);
  notifyJournalChanged();
}

export async function flushMeyEnlightenJournals(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["journal"],
    async pushOp(op) {
      if (op.store !== "journal") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_enlighten_journals")
          .delete()
          .eq("user_id", user.id)
          .eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyJournalRow>;
      const { error } = await client.from("meyavatar_enlighten_journals").upsert(
        {
          user_id: user.id,
          id: op.rowId,
          title: payload.title ?? "",
          day: payload.day ?? "",
          eye: payload.eye ?? "",
          content: payload.content ?? "",
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,id" },
      );
      if (error) throw error;
    },
  });

  const pending = new Set(
    (await meyPendingOps()).filter((op) => op.store === "journal").map((op) => op.rowId),
  );
  const { data: rows, error } = await client
    .from("meyavatar_enlighten_journals")
    .select("id,title,day,eye,content,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  for (const row of (rows ?? []) as Array<{
    id: string;
    title: string;
    day: string;
    eye: MeyGatewayElement;
    content: string;
    updated_at: string;
  }>) {
    if (pending.has(row.id)) continue;
    const local = await meyDbGet<MeyJournalRow>("journal", row.id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("journal", { ...row });
    }
  }
  return result;
}
