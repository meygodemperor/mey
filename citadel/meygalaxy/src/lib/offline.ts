/**
 * MeyGalaxy offline-first stores.
 *
 * The dossier library and the owner's design bundles mirror into
 * IndexedDB (the UI can read them offline; the seat pages themselves are
 * server-rendered, so the mirrors serve as the offline cache + the
 * design-editing working copy). Design edits and research entries made
 * offline land in the outbox and sync through the /api routes, which
 * re-derive everything server-side — a retried flush can never
 * double-apply (set-qty is absolute, research carries a client id).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMeySyncedStore,
  kickMeyFlush,
  meyFlushOutbox,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import type { Design, DesignPart, Part, World } from "./board-types";

export interface WorldMirrorRow {
  id: string;
  updated_at: string;
  world: World;
}

export interface DesignBundleRow {
  id: string;
  updated_at: string;
  design: Design;
  composition: DesignPart[];
  catalogue: Part[];
}

export type OutboxOp =
  | { type: "design-qty"; design_id: string; part_id: string; qty: number }
  | { type: "research-create"; client_id: string; title: string; body: string; tag: string };

export interface OutboxRow {
  id: string;
  updated_at: string;
  op: OutboxOp;
}

export const worldStore = createMeySyncedStore<WorldMirrorRow>("meygalaxy-worlds");
export const designStore = createMeySyncedStore<DesignBundleRow>("meygalaxy-designs");
export const outboxStore = createMeySyncedStore<OutboxRow>("meygalaxy-outbox");

async function pullDesignBundle(client: SupabaseClient, designId: string): Promise<DesignBundleRow | null> {
  const [{ data: design }, { data: composition }, { data: catalogue }] = await Promise.all([
    client.from("meygalaxy_designs").select("*").eq("id", designId).maybeSingle(),
    client.from("meygalaxy_design_parts").select("*").eq("design_id", designId),
    client.from("meygalaxy_parts").select("*").order("name"),
  ]);
  if (!design) return null;
  return {
    id: designId,
    updated_at: new Date().toISOString(),
    design: design as Design,
    composition: (composition ?? []) as DesignPart[],
    catalogue: (catalogue ?? []) as Part[],
  };
}

export async function flushMeyGalaxy(client: SupabaseClient): Promise<MeyFlushResult> {
  return meyFlushOutbox({
    stores: ["meygalaxy-worlds", "meygalaxy-designs", "meygalaxy-outbox"],
    async pullStore(storeName) {
      if (storeName === "meygalaxy-worlds") {
        const { data, error } = await client.from("meygalaxy_worlds").select("*").order("created_at");
        if (error) throw error;
        return ((data ?? []) as World[]).map((world) => ({
          id: world.id,
          updated_at: new Date().toISOString(),
          world,
        })) as unknown as Record<string, unknown>[];
      }
      if (storeName === "meygalaxy-designs") {
        const { data: designs, error } = await client.from("meygalaxy_designs").select("id").order("name");
        if (error) throw error;
        const rows: DesignBundleRow[] = [];
        for (const d of designs ?? []) {
          const bundle = await pullDesignBundle(client, d.id as string);
          if (bundle) rows.push(bundle);
        }
        return rows as unknown as Record<string, unknown>[];
      }
      return [];
    },
    async pushOp(op) {
      if (op.store !== "meygalaxy-outbox") return; // mirrors are read-only pulls
      const payload = (op.payload ?? {}) as unknown as OutboxRow;
      const body =
        payload.op.type === "design-qty"
          ? { action: "set-qty", design_id: payload.op.design_id, part_id: payload.op.part_id, qty: payload.op.qty }
          : { client_id: payload.op.client_id, title: payload.op.title, body: payload.op.body, tag: payload.op.tag };
      const route = payload.op.type === "design-qty" ? "/api/designs" : "/api/research";
      const res = await fetch(route, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`sync failed (${res.status})`);
    },
  });
}

/** Queue a design qty edit: try the route now, fall back to the outbox. */
export async function setDesignQty(designId: string, partId: string, qty: number): Promise<"synced" | "queued"> {
  try {
    const res = await fetch("/api/designs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "set-qty", design_id: designId, part_id: partId, qty }),
    });
    if (!res.ok) throw new Error(`design sync failed (${res.status})`);
    return "synced";
  } catch {
    await outboxStore.write({
      id: crypto.randomUUID(),
      updated_at: new Date().toISOString(),
      op: { type: "design-qty", design_id: designId, part_id: partId, qty },
    });
    kickMeyFlush();
    return "queued";
  }
}

/** Queue a research entry: try the route now, fall back to the outbox. */
export async function submitResearch(title: string, body: string, tag: string): Promise<"synced" | "queued"> {
  try {
    const res = await fetch("/api/research", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_id: crypto.randomUUID(), title, body, tag }),
    });
    if (!res.ok) throw new Error(`research sync failed (${res.status})`);
    return "synced";
  } catch {
    await outboxStore.write({
      id: crypto.randomUUID(),
      updated_at: new Date().toISOString(),
      op: { type: "research-create", client_id: crypto.randomUUID(), title, body, tag },
    });
    kickMeyFlush();
    return "queued";
  }
}
