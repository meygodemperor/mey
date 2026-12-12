/**
 * Local-first write helpers — every write lands in the mirror + outbox
 * first (works offline), then the flush posts it to the validating
 * route. Server rejection (e.g. composer overage) surfaces on next
 * flush; the Hero seat pre-checks with the same pure module.
 */
"use client";

import { entriesStore, charactersStore, grantsStore, newId, nowIso, kickFlush, type STORES } from "./stores";
import type { EntryKind } from "./board-types";

type StoreName = keyof typeof STORES;

export async function writeRow<S extends StoreName>(
  store: S,
  row: Record<string, unknown>,
): Promise<void> {
  const target = (await import("./stores")).STORES[store] as unknown as {
    write: (r: Record<string, unknown>) => Promise<void>;
  };
  await target.write({ ...row, updated_at: nowIso() });
  kickFlush();
}

export async function removeRow(store: StoreName, id: string, workspaceId: string): Promise<void> {
  const { STORES: all } = await import("./stores");
  const target = all[store] as unknown as {
    remove: (id: string) => Promise<void>;
  };
  // Seed the remove op with its workspace so the push handler can route it;
  // the server row lookup is the fallback when the payload is coalesced away.
  const { meyEnqueueOp } = await import("@meymatrix/pwa/sync");
  await meyEnqueueOp({ store, op: "remove", rowId: id, payload: { id, workspace_id: workspaceId }, updatedAt: nowIso() });
  await target.remove(id);
  kickFlush();
}

export interface NewEntryInput {
  workspaceId: string;
  kind: EntryKind;
  title: string;
  body?: string;
  status?: string;
}

export async function createEntry(input: NewEntryInput) {
  const now = nowIso();
  const row = {
    id: newId(),
    workspace_id: input.workspaceId,
    kind: input.kind,
    title: input.title.trim(),
    body: input.body ?? "",
    status: input.status ?? "",
    created_at: now,
    updated_at: now,
  };
  await entriesStore.write(row);
  kickFlush();
  return row;
}

export async function createCharacter(
  workspaceId: string,
  input: { title: string; alias?: string; notes?: string; body?: string },
) {
  const entry = await createEntry({
    workspaceId,
    kind: "character",
    title: input.title,
    body: input.body ?? input.notes ?? "",
    status: "active",
  });
  const now = nowIso();
  const character = {
    id: newId(),
    workspace_id: workspaceId,
    entry_id: entry.id,
    alias: input.alias ?? "",
    status_flag: "active",
    died_era: null,
    died_month: null,
    died_day: null,
    notes: input.notes ?? "",
    finished: false,
    created_at: now,
    updated_at: now,
  };
  await charactersStore.write(character);
  kickFlush();
  return character;
}

/** Set (or clear, tierIndex = null) a hero's tier on one power. */
export async function setGrant(
  workspaceId: string,
  characterId: string,
  powerId: string,
  tierIndex: number | null,
  existingGrantId?: string,
) {
  if (tierIndex == null) {
    if (existingGrantId) await grantsStore.remove(existingGrantId);
    kickFlush();
    return;
  }
  const now = nowIso();
  await grantsStore.write({
    id: existingGrantId ?? newId(),
    workspace_id: workspaceId,
    character_id: characterId,
    power_id: powerId,
    tier_index: tierIndex,
    created_at: now,
    updated_at: now,
  });
  kickFlush();
}
