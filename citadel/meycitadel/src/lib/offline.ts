/**
 * MeyCitadel offline-first layer for journal entries and practice
 * check-ins.
 *
 * Ops land in IndexedDB stores BEFORE any network call, then POST to
 * their route handlers (which own the ownership rules); the flush
 * (registered in MeyPwaMount) drains on reconnect. Journal ops dedupe
 * on (profile, client_id); practice ops on (enrolment, item, day) —
 * both server-applied idempotently, so a retry can never double-apply.
 * The UI reads server data on load; pending ops show immediately.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  meyFlushOutbox,
  kickMeyFlush,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface JournalOp {
  id: string; // client_id (stable dedupe key)
  updated_at: string;
  client_id: string;
  title: string;
  body: string;
  mood: string;
  entry_on: string;
}

export interface PracticeOp {
  id: string; // enrolment_id:item_id:done_on
  updated_at: string;
  enrolment_id: string;
  item_id: string;
  done_on: string;
  checked: boolean;
}

export const journalStore = createMeySyncedStore<JournalOp>("meycitadel-journal");
export const practiceStore = createMeySyncedStore<PracticeOp>("meycitadel-practice");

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

export async function enqueueJournal(op: JournalOp): Promise<void> {
  await journalStore.write(op);
  kickMeyFlush();
}

export async function enqueuePractice(op: PracticeOp): Promise<void> {
  await practiceStore.write(op);
  kickMeyFlush();
}

export async function flushMeyCitadel(client: SupabaseClient): Promise<MeyFlushResult> {
  void client;
  return meyFlushOutbox({
    stores: ["meycitadel-journal", "meycitadel-practice"],
    async pullStore() {
      return [];
    },
    async pushOp(op) {
      const payload = op.payload as unknown as JournalOp & PracticeOp;
      if (op.store === "meycitadel-journal") {
        const ok = await postJson("/api/journal", {
          client_id: payload.client_id,
          title: payload.title,
          body: payload.body,
          mood: payload.mood,
          entry_on: payload.entry_on,
        });
        if (!ok) throw new Error("journal sync failed");
      } else if (op.store === "meycitadel-practice") {
        const ok = await postJson("/api/practice", {
          enrolment_id: payload.enrolment_id,
          item_id: payload.item_id,
          done_on: payload.done_on,
          checked: payload.checked,
        });
        if (!ok) throw new Error("practice sync failed");
      }
    },
  });
}
