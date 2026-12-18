/**
 * Offline-first mirrors — IndexedDB is what the UI reads; Supabase
 * converges on flush. Writes land locally first (outbox coalesces per
 * row), the push handler posts each op to the validating routes
 * (/api/upsert, /api/remove), and pull refreshes mirrors with the kit
 * rule: pending local ops win, otherwise last-synced wins per row.
 */
import { createMeySyncedStore, kickMeyFlush, meyFlushOutbox, type MeySyncOp } from "@meymatrix/pwa/sync";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { STORE_TABLES, type StoreName } from "./board-types";
import type {
  CalendarRow, CharacterRow, EntryRow, EventRow, GrantRow, IssueRow,
  MembershipRow, PlaneRow, PlaceRow, PowerRow, RelationshipRow, WorkspaceRow,
} from "./board-types";

export const workspacesStore = createMeySyncedStore<WorkspaceRow>("workspaces");
export const membershipsStore = createMeySyncedStore<MembershipRow>("memberships");
export const entriesStore = createMeySyncedStore<EntryRow>("entries");
export const charactersStore = createMeySyncedStore<CharacterRow>("characters");
export const powersStore = createMeySyncedStore<PowerRow>("powers");
export const grantsStore = createMeySyncedStore<GrantRow>("grants");
export const relationshipsStore = createMeySyncedStore<RelationshipRow>("relationships");
export const planesStore = createMeySyncedStore<PlaneRow>("planes");
export const placesStore = createMeySyncedStore<PlaceRow>("places");
export const calendarStore = createMeySyncedStore<CalendarRow>("calendar");
export const eventsStore = createMeySyncedStore<EventRow>("events");
export const issuesStore = createMeySyncedStore<IssueRow>("issues");

export const STORES = {
  workspaces: workspacesStore,
  memberships: membershipsStore,
  entries: entriesStore,
  characters: charactersStore,
  powers: powersStore,
  grants: grantsStore,
  relationships: relationshipsStore,
  planes: planesStore,
  places: placesStore,
  calendar: calendarStore,
  events: eventsStore,
  issues: issuesStore,
} as const;

export const STORE_NAMES = Object.keys(STORES) as StoreName[];

export function newId(): string {
  return crypto.randomUUID();
}
export function nowIso(): string {
  return new Date().toISOString();
}

async function postJson(path: string, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  if (!res.ok) {
    let msg = `sync failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      /* keep generic */
    }
    throw new Error(msg);
  }
}

export async function flushMultiverse() {
  const client = getBrowserClient();
  return meyFlushOutbox({
    stores: STORE_NAMES,
    async pushOp(op: MeySyncOp) {
      if (op.op === "remove") {
        const payload = (op.payload ?? {}) as { workspace_id?: string };
        await postJson("/api/remove", { store: op.store, id: op.rowId, workspaceId: payload.workspace_id ?? "" });
        return;
      }
      const row = op.payload as Record<string, unknown>;
      await postJson("/api/upsert", { store: op.store, row });
    },
    async pullStore(store: string) {
      const table = STORE_TABLES[store as StoreName];
      if (!table) return [];
      const { data, error } = await client.from(table).select("*").limit(2000);
      if (error) throw new Error(error.message);
      return (data ?? []) as Record<string, unknown>[];
    },
  });
}

export function kickFlush(): void {
  kickMeyFlush();
}
