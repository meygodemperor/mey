/**
 * Manifestations — the earth seat's work, local-first mirror of
 * `meyavatar_manifestations`. A manifestation is a recipe instance: the
 * Christmas Gift recipe materialized per recipient, or the MeyAvatar
 * Festival. Nodes carry their graph layout + completion/mystery states;
 * writes here are what the cloud quest evaluator later converges quests
 * against (root completed ⟹ bound quest part completes).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MeyGatewayElement } from "@meymatrix/ui";
import {
  createMeySyncedStore,
  meyDbDelete,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";
import { randomUUID } from "./id";
import { meyUnconvergedRowIds } from "./unconverged";
import {
  applyManifestNodeState,
  instantiateManifestationData,
  manifestationName,
  relabelManifestNodes,
  substituteManifestLabel,
  getMeyManifestRecipe,
  type MeyManifestationData,
  type MeyManifestNode,
  type MeyManifestNodeMode,
  type MeyManifestEdge,
} from "./manifest-recipes";

export interface MeyManifestationRow extends MeyManifestationData {
  id: string;
  updated_at: string;
  eye: MeyGatewayElement;
  nodes: MeyManifestNode[];
  edges: MeyManifestEdge[];
}

const manifestationsStore = createMeySyncedStore<MeyManifestationRow>("manifestations");

/** Live mirror — backs `useMeyStoreRows` so the shelf paints stored rows on first render. */
export const meyManifestationsStore = manifestationsStore;

/** Fired after any manifestation write so quest evaluation + live views refresh. */
export const MEY_MANIFEST_EVENT = "meymanifestchange";

function notifyManifestChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MEY_MANIFEST_EVENT));
}

function nowIso(): string {
  return new Date().toISOString();
}

export async function readMeyManifestations(): Promise<MeyManifestationRow[]> {
  return manifestationsStore.readAll();
}

export async function readMeyManifestation(id: string): Promise<MeyManifestationRow | null> {
  return manifestationsStore.read(id);
}

/**
 * Mint an instance of a recipe with params substituted into the labels.
 * The instance is a materialized copy — later recipe edits never reach it;
 * param edits re-label from the template with states preserved.
 */
export async function instantiateMeyManifestation(
  recipeId: string,
  params: Record<string, string>,
  opts: { id?: string; initialModes?: Record<string, MeyManifestNodeMode> } = {},
): Promise<MeyManifestationRow | null> {
  const data = instantiateManifestationData(recipeId, params);
  if (!data) return null;

  let nodes = data.nodes;
  let status: MeyManifestationRow["status"] = data.status;
  for (const [nodeId, mode] of Object.entries(opts.initialModes ?? {})) {
    const applied = applyManifestNodeState(nodes, data.rootId, nodeId, mode);
    nodes = applied.nodes;
    status = applied.status;
  }

  const row: MeyManifestationRow = {
    ...data,
    id: opts.id ?? `mf-${randomUUID()}`,
    updated_at: nowIso(),
    eye: data.eye as MeyGatewayElement,
    params: { ...params },
    nodes,
    edges: data.edges.map((edge) => ({ ...edge })),
    status,
  };
  await manifestationsStore.write(row);
  notifyManifestChanged();
  return row;
}

/** Edit an instance's params — labels re-render from the recipe, states survive. */
export async function setMeyManifestationParams(
  manifestationId: string,
  params: Record<string, string>,
): Promise<void> {
  const row = await manifestationsStore.read(manifestationId);
  if (!row) return;
  const recipe = getMeyManifestRecipe(row.recipeId);
  const nodes = recipe ? relabelManifestNodes(recipe, row.nodes, params) : row.nodes;
  const name = recipe ? manifestationName(recipe, params) : row.name;
  await manifestationsStore.write({
    ...row,
    params: { ...row.params, ...params },
    nodes,
    name,
    updated_at: nowIso(),
  });
  notifyManifestChanged();
}

/** Complete / mystery / clear one node. Root completion flips status. */
export async function setMeyManifestNodeState(
  manifestationId: string,
  nodeId: string,
  mode: MeyManifestNodeMode,
): Promise<void> {
  const row = await manifestationsStore.read(manifestationId);
  if (!row) return;
  const applied = applyManifestNodeState(row.nodes, row.rootId, nodeId, mode);
  await manifestationsStore.write({
    ...row,
    nodes: applied.nodes,
    status: applied.status,
    updated_at: nowIso(),
  });
  notifyManifestChanged();
}

export async function completeMeyManifestNode(manifestationId: string, nodeId: string): Promise<void> {
  await setMeyManifestNodeState(manifestationId, nodeId, "completed");
}

/** X toggles mystery — counts as satisfied for unlocking, never as crafted. */
export async function toggleMeyManifestMystery(manifestationId: string, nodeId: string): Promise<void> {
  const row = await manifestationsStore.read(manifestationId);
  const node = row?.nodes.find((n) => n.id === nodeId);
  if (!row || !node || node.completed) return;
  await setMeyManifestNodeState(manifestationId, nodeId, node.mystery ? "clear" : "mystery");
}

// ---------------------------------------------------------------------------
// Seeds — the festival preview (states carried over from the mock stage)
// plus one Christmas-gift manifestation per recipient, fixed ids.
// ---------------------------------------------------------------------------

export const SEED_GIFT_IDS = [
  "seed-gift-corrie",
  "seed-gift-christa",
  "seed-gift-wendy",
  "seed-gift-brother",
] as const;

/** One whirlybird per person, each in its own colour (editable per variant). */
const SEED_GIFTS: Array<{ id: string; recipient: string; gift: string }> = [
  { id: "seed-gift-corrie", recipient: "Corrie", gift: "Red whirlybird" },
  { id: "seed-gift-christa", recipient: "Christa", gift: "Blue whirlybird" },
  { id: "seed-gift-wendy", recipient: "Wendy", gift: "Yellow whirlybird" },
  { id: "seed-gift-brother", recipient: "Ruben", gift: "Green whirlybird" },
];

/**
 * Re-derive an existing instance's template fields (layout, labels, edges)
 * from its recipe while preserving node states — this is how recipe fixes
 * (e.g. the Christmas-gift step order) reach gifts already minted.
 */
async function syncManifestationTemplate(row: MeyManifestationRow): Promise<void> {
  const recipe = getMeyManifestRecipe(row.recipeId);
  if (!recipe) return;
  const byId = new Map(row.nodes.map((node) => [node.id, node] as const));
  const nodes: MeyManifestNode[] = recipe.nodes.map((template) => {
    const existing = byId.get(template.id);
    return {
      ...template,
      label: substituteManifestLabel(template.label, row.params),
      completed: existing?.completed ?? false,
      mystery: existing?.mystery ?? false,
    };
  });
  const edges = recipe.edges.map((edge) => ({ ...edge }));
  if (
    JSON.stringify(nodes) === JSON.stringify(row.nodes) &&
    JSON.stringify(edges) === JSON.stringify(row.edges)
  ) {
    return;
  }
  await manifestationsStore.write({ ...row, nodes, edges, updated_at: nowIso() });
  notifyManifestChanged();
}

/** Write seed manifestations if missing; existing rows get template updates, progress preserved. */
export async function ensureMeyManifestSeeds(): Promise<void> {
  const festival = await manifestationsStore.read("seed-meyavatar-festival");
  if (!festival) {
    await instantiateMeyManifestation("meyavatar-festival", {}, {
      id: "seed-meyavatar-festival",
      initialModes: {
        entertainment: "completed",
        vendors: "completed",
        cleanup: "completed",
        "mey-vendors": "mystery",
        security: "mystery",
      },
    });
  } else {
    await syncManifestationTemplate(festival);
  }
  for (const gift of SEED_GIFTS) {
    const existing = await manifestationsStore.read(gift.id);
    if (!existing) {
      await instantiateMeyManifestation(
        "christmas-gift",
        { recipient: gift.recipient, gift: gift.gift, _ideaSeeded: "1" },
        { id: gift.id, initialModes: { ideate: "completed" } },
      );
    } else {
      await syncManifestationTemplate(existing);
      // One-time backfill for rows minted before the plan was set: the
      // whirlybird gift param, and Idea done (the idea phase is finished
      // for every gift). Marker keeps later manual clears respected.
      const fresh = await manifestationsStore.read(gift.id);
      if (fresh) {
        const params = { ...fresh.params };
        let nodes = fresh.nodes;
        let status = fresh.status;
        let changed = false;
        if (!(params.gift ?? "").trim()) {
          params.gift = gift.gift;
          changed = true;
        }
        if (fresh.id === "seed-gift-brother" && params.recipient === "Brother") {
          params.recipient = "Ruben";
          const recipe = getMeyManifestRecipe(fresh.recipeId);
          if (recipe) nodes = relabelManifestNodes(recipe, nodes, params);
          changed = true;
        }
        if (params._ideaSeeded !== "1") {
          const applied = applyManifestNodeState(nodes, fresh.rootId, "ideate", "completed");
          nodes = applied.nodes;
          status = applied.status;
          params._ideaSeeded = "1";
          changed = true;
        }
        if (changed) {
          await manifestationsStore.write({ ...fresh, params, nodes, status, updated_at: nowIso() });
          notifyManifestChanged();
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Flush — converge the mirror with `meyavatar_manifestations` (LWW).
// ---------------------------------------------------------------------------

export async function flushMeyManifestations(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox<MeyManifestationRow>({
    stores: ["manifestations"],
    async pushOp(op) {
      if (op.store !== "manifestations") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meyavatar_manifestations")
          .delete()
          .eq("user_id", user.id)
          .eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Partial<MeyManifestationRow>;
      const { error } = await client.from("meyavatar_manifestations").upsert(
        {
          user_id: user.id,
          id: op.rowId,
          recipe_id: payload.recipeId ?? "",
          name: payload.name ?? "",
          eye: payload.eye ?? "sun",
          params: payload.params ?? {},
          nodes: payload.nodes ?? [],
          edges: payload.edges ?? [],
          root_id: payload.rootId ?? "",
          status: payload.status ?? "active",
          updated_at: (payload.updated_at as string) ?? op.updatedAt,
        },
        { onConflict: "user_id,id" },
      );
      if (error) throw error;
    },
  });

  // Unconverged includes dead-lettered refusals — see ./unconverged.
  const pending = await meyUnconvergedRowIds("manifestations");
  const { data: rows, error } = await client
    .from("meyavatar_manifestations")
    .select("id,recipe_id,name,eye,params,nodes,edges,root_id,status,updated_at")
    .eq("user_id", user.id);
  if (error) throw error;
  for (const row of (rows ?? []) as Array<{
    id: string; recipe_id: string; name: string; eye: string;
    params: Record<string, string>; nodes: MeyManifestNode[]; edges: MeyManifestEdge[];
    root_id: string; status: string; updated_at: string;
  }>) {
    if (pending.has(row.id)) continue;
    const local = await meyDbGet<MeyManifestationRow>("manifestations", row.id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("manifestations", {
        id: row.id,
        recipeId: row.recipe_id,
        name: row.name,
        eye: row.eye as MeyGatewayElement,
        params: row.params ?? {},
        nodes: row.nodes ?? [],
        edges: row.edges ?? [],
        rootId: row.root_id,
        status: row.status === "completed" ? "completed" : "active",
        updated_at: row.updated_at,
      });
    }
  }
  if (pending.size === 0) {
    const serverIds = new Set(((rows ?? []) as Array<{ id: string }>).map((r) => r.id));
    const local = await manifestationsStore.readAll();
    for (const row of local) {
      if (!serverIds.has(row.id)) await meyDbDelete("manifestations", row.id);
    }
  }
  return result;
}
