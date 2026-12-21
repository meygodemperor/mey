/**
 * MeyAvatar MCP quest + manifestation data — the AI authoring surface.
 * Same sync contract as `data.ts`: client-owned ids, `updated_at` LWW,
 * service client with `user_id` forced into every query. Quest scripts are
 * validated with the shared parser at write time; node completions and
 * board writes converge through the cloud evaluator (`quest-eval.ts`).
 */
import { randomUUID } from "node:crypto";
import { meyMcpService } from "./service";
import { evaluateMeyQuestsForUser } from "./quest-eval";
import { parseQuestScript } from "../quest-script";
import {
  MEY_MANIFEST_RECIPES,
  applyManifestNodeState,
  getMeyManifestRecipe,
  instantiateManifestationData,
  isRootCompleted,
  manifestationName,
  relabelManifestNodes,
  type MeyManifestationData,
  type MeyManifestNode,
  type MeyManifestNodeMode,
} from "../manifest-recipes";
import { meyMcpToday } from "./day";

const nowIso = (): string => new Date().toISOString();

const MEY_CONTENT_CURATOR_QUEST_ID = "seed-content-curator";

function dayDiffDays(fromDay: string, toDay: string): number {
  const a = Date.parse(`${fromDay}T00:00:00Z`);
  const b = Date.parse(`${toDay}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}


export interface MeyMcpQuestPart {
  id: string;
  name: string;
  done: boolean;
  bonusMarks: Array<{ element: string; points: number }>;
  manifestationId?: string | null;
}

export interface MeyMcpQuestRow {
  id: string;
  name: string;
  description: string;
  multi: boolean;
  status: string;
  primaryEye: string;
  done: boolean;
  bonusMarks: Array<{ element: string; points: number }>;
  parts: MeyMcpQuestPart[];
  script: string;
  scriptState: Record<string, unknown>;
  updated_at: string;
}

export interface MeyMcpQuestInput {
  name: string;
  description?: string;
  multi?: boolean;
  primaryEye?: string;
  bonusMarks?: Array<{ element: string; points: number }>;
  script?: string;
  parts?: Array<{
    name: string;
    manifestationId?: string | null;
    bonusMarks?: Array<{ element: string; points: number }>;
  }>;
}

interface ServerQuest {
  id: string;
  name: string;
  description: string;
  multi: boolean;
  status: string;
  primary_eye: string;
  done: boolean;
  bonus_marks: Array<{ element: string; points: number }>;
  parts: MeyMcpQuestPart[];
  script: string;
  script_state: Record<string, unknown>;
  updated_at: string;
}

function toQuest(row: ServerQuest): MeyMcpQuestRow {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    multi: row.multi,
    status: row.status,
    primaryEye: row.primary_eye,
    done: row.done,
    bonusMarks: row.bonus_marks ?? [],
    parts: (row.parts ?? []).map((p) => ({ ...p, bonusMarks: p.bonusMarks ?? [], manifestationId: p.manifestationId ?? null })),
    script: row.script ?? "",
    scriptState: row.script_state ?? {},
    updated_at: row.updated_at,
  };
}

const QUEST_COLS =
  "id,name,description,multi,status,primary_eye,done,bonus_marks,parts,script,script_state,updated_at";

export async function meyMcpListQuests(userId: string): Promise<MeyMcpQuestRow[]> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_quests")
    .select(QUEST_COLS)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as ServerQuest[]).map(toQuest);
}

export async function meyMcpGetQuest(userId: string, id: string): Promise<MeyMcpQuestRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_quests")
    .select(QUEST_COLS)
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toQuest(data as ServerQuest) : null;
}

export async function meyMcpCreateQuest(userId: string, input: MeyMcpQuestInput): Promise<MeyMcpQuestRow> {
  const script = input.script ?? "";
  const parsed = parseQuestScript(script);
  if (!parsed.ok) {
    throw new Error(`Invalid quest script: ${parsed.errors.map((e) => `line ${e.line}: ${e.message}`).join(" ")}`);
  }
  const id = `q-${randomUUID()}`;
  const multi = input.multi ?? false;
  const parts: MeyMcpQuestPart[] = multi
    ? (input.parts ?? []).map((part, i) => ({
        id: `${id}-part-${i + 1}`,
        name: part.name.trim(),
        done: false,
        bonusMarks: part.bonusMarks ?? [],
        manifestationId: part.manifestationId ?? null,
      }))
    : [];
  const row = {
    user_id: userId,
    id,
    name: input.name.trim() || "Untitled quest",
    description: input.description ?? "",
    multi,
    status: "backlog",
    primary_eye: input.primaryEye ?? "sun",
    done: false,
    bonus_marks: multi ? [] : (input.bonusMarks ?? []),
    parts,
    script,
    script_state: {},
    updated_at: nowIso(),
  };
  const { data, error } = await meyMcpService()
    .from("meyavatar_quests")
    .insert(row)
    .select(QUEST_COLS)
    .single();
  if (error) throw error;
  const quest = toQuest(data as ServerQuest);
  if (script.trim() !== "") {
    // A fresh scripted quest converges immediately (e.g. threshold seeding).
    await evaluateMeyQuestsForUser(userId, meyMcpToday(null)).catch(() => {});
  }
  return (await meyMcpGetQuest(userId, id)) ?? quest;
}

export async function meyMcpUpdateQuest(
  userId: string,
  id: string,
  patch: Partial<MeyMcpQuestInput> & { status?: string },
): Promise<MeyMcpQuestRow | null> {
  const existing = await meyMcpGetQuest(userId, id);
  if (!existing) return null;
  if (patch.script != null) {
    const parsed = parseQuestScript(patch.script);
    if (!parsed.ok) {
      throw new Error(`Invalid quest script: ${parsed.errors.map((e) => `line ${e.line}: ${e.message}`).join(" ")}`);
    }
  }
  const parts: MeyMcpQuestPart[] =
    patch.parts != null
      ? patch.parts.map((part, i) => {
          const kept = existing.parts.find((p) => p.name === part.name) ?? existing.parts[i];
          return {
            id: kept?.id ?? `${id}-part-${i + 1}`,
            name: part.name.trim(),
            done: kept?.done ?? false,
            bonusMarks: part.bonusMarks ?? kept?.bonusMarks ?? [],
            manifestationId: part.manifestationId ?? kept?.manifestationId ?? null,
          };
        })
      : existing.parts;
  const { data, error } = await meyMcpService()
    .from("meyavatar_quests")
    .update({
      name: patch.name?.trim() || existing.name,
      description: patch.description ?? existing.description,
      multi: patch.multi ?? existing.multi,
      status: patch.status ?? existing.status,
      primary_eye: patch.primaryEye ?? existing.primaryEye,
      bonus_marks: patch.bonusMarks ?? existing.bonusMarks,
      parts,
      script: patch.script ?? existing.script,
      updated_at: nowIso(),
    })
    .eq("user_id", userId)
    .eq("id", id)
    .select(QUEST_COLS)
    .maybeSingle();
  if (error) throw error;
  return data ? toQuest(data as ServerQuest) : null;
}

export async function meyMcpDeleteQuest(userId: string, id: string): Promise<boolean> {
  const client = meyMcpService();
  const { error: awardError } = await client.from("meyavatar_quest_awards").delete().eq("user_id", userId).eq("quest_id", id);
  if (awardError) throw awardError;
  const { data, error } = await client
    .from("meyavatar_quests")
    .delete()
    .eq("user_id", userId)
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

async function markEyeDone(userId: string, element: string, day: string): Promise<void> {
  const client = meyMcpService();
  const { data } = await client
    .from("meyavatar_transcend")
    .select("note")
    .eq("user_id", userId)
    .eq("element", element)
    .eq("day", day)
    .maybeSingle();
  const { error } = await client.from("meyavatar_transcend").upsert(
    { user_id: userId, element, day, status: "done", note: (data as { note: string } | null)?.note ?? "", updated_at: nowIso() },
    { onConflict: "user_id,element,day" },
  );
  if (error) throw error;
}

async function bankPartAward(userId: string, questId: string, part: MeyMcpQuestPart, day: string): Promise<void> {
  const points = (part.bonusMarks ?? []).reduce((sum, m) => sum + Math.max(0, Math.floor(m.points)), 0);
  if (points <= 0) return;
  // One-shot per part: a re-bank must never re-stamp the award's day,
  // or yesterday's bonus resurrects on today's card.
  const { data: existing } = await meyMcpService()
    .from("meyavatar_quest_awards")
    .select("id")
    .eq("user_id", userId)
    .eq("id", `${questId}:${part.id}`)
    .maybeSingle();
  if (existing) return;
  const { error } = await meyMcpService().from("meyavatar_quest_awards").upsert(
    { user_id: userId, id: `${questId}:${part.id}`, quest_id: questId, part_id: part.id, day, points, updated_at: nowIso() },
    { onConflict: "user_id,id" },
  );
  if (error) throw error;
}

/**
 * Drive a bound manifestation's root to match a manual part toggle. The
 * evaluator converges bound parts from root state on every pass, so a
 * part-only completion is reverted (bonus retracted) at the next ping —
 * root-first makes manual MCP completion durable. The root write runs
 * its own evaluation, which completes/retracts the part through the
 * normal engine path when the quest script binds it.
 */
async function syncBoundManifestationRoot(
  userId: string,
  part: MeyMcpQuestPart,
  mode: MeyManifestNodeMode,
  timezone: string | null,
): Promise<void> {
  if (!part.manifestationId) return;
  const manifestation = await meyMcpGetManifestation(userId, part.manifestationId);
  if (!manifestation) return;
  await meyMcpSetManifestationNode(userId, part.manifestationId, manifestation.rootId, mode, timezone);
}

/** Manual part completion — the app's contract, server-side. Bound parts complete their manifestation root first so the completion sticks. */
export async function meyMcpCompleteQuestPart(
  userId: string,
  questId: string,
  partId: string,
  timezone: string | null,
): Promise<MeyMcpQuestRow | null> {
  let quest = await meyMcpGetQuest(userId, questId);
  if (!quest || !quest.multi) return null;
  let part = quest.parts.find((p) => p.id === partId);
  if (!part || part.done) return quest;
  if (part.manifestationId) {
    await syncBoundManifestationRoot(userId, part, "completed", timezone);
    const fresh = await meyMcpGetQuest(userId, questId);
    const freshPart = fresh?.parts.find((p) => p.id === partId);
    if (freshPart?.done) return fresh;
    if (fresh) {
      quest = fresh;
      part = freshPart ?? part;
    }
  }
  const day = meyMcpToday(timezone);
  await markEyeDone(userId, quest.primaryEye, day);
  await bankPartAward(userId, questId, part, day);
  const parts = quest.parts.map((p) => (p.id === partId ? { ...p, done: true } : p));
  const status = parts.every((p) => p.done) ? "completed" : quest.status;
  const { data, error } = await meyMcpService()
    .from("meyavatar_quests")
    .update({ parts, status, updated_at: nowIso() })
    .eq("user_id", userId)
    .eq("id", questId)
    .select(QUEST_COLS)
    .maybeSingle();
  if (error) throw error;
  return data ? toQuest(data as ServerQuest) : null;
}

export async function meyMcpUncompleteQuestPart(
  userId: string,
  questId: string,
  partId: string,
  timezone: string | null,
): Promise<MeyMcpQuestRow | null> {
  let quest = await meyMcpGetQuest(userId, questId);
  if (!quest || !quest.multi) return null;
  let part = quest.parts.find((p) => p.id === partId);
  if (!part || !part.done) return quest;
  if (part.manifestationId) {
    await syncBoundManifestationRoot(userId, part, "clear", timezone);
    const fresh = await meyMcpGetQuest(userId, questId);
    const freshPart = fresh?.parts.find((p) => p.id === partId);
    if (fresh && freshPart && !freshPart.done) return fresh;
    if (fresh) {
      quest = fresh;
      part = freshPart ?? part;
    }
  }
  const client = meyMcpService();
  const { error: awardError } = await client
    .from("meyavatar_quest_awards")
    .delete()
    .eq("user_id", userId)
    .eq("id", `${questId}:${partId}`);
  if (awardError) throw awardError;
  const parts = quest.parts.map((p) => (p.id === partId ? { ...p, done: false } : p));
  const { data, error } = await client
    .from("meyavatar_quests")
    .update({ parts, status: quest.status === "completed" ? "active" : quest.status, updated_at: nowIso() })
    .eq("user_id", userId)
    .eq("id", questId)
    .select(QUEST_COLS)
    .maybeSingle();
  if (error) throw error;
  return data ? toQuest(data as ServerQuest) : null;
}

async function bankQuestAwardOnce(userId: string, questId: string, day: string, points: number, awardId = `${questId}:quest`): Promise<boolean> {
  if (points <= 0) return false;
  const client = meyMcpService();
  const { data: existing } = await client
    .from("meyavatar_quest_awards")
    .select("id")
    .eq("user_id", userId)
    .eq("id", awardId)
    .maybeSingle();
  if (existing) return false;
  const { error } = await client.from("meyavatar_quest_awards").upsert(
    { user_id: userId, id: awardId, quest_id: questId, part_id: null, day, points, updated_at: nowIso() },
    { onConflict: "user_id,id" },
  );
  if (error) throw error;
  return true;
}

/** Manual single-quest completion (server-side). Content Curator is repeatable daily with gap-based points. */
export async function meyMcpCompleteQuest(userId: string, questId: string, timezone: string | null): Promise<MeyMcpQuestRow | null> {
  const quest = await meyMcpGetQuest(userId, questId);
  if (!quest || quest.multi) return null;
  const day = meyMcpToday(timezone);
  if (quest.id === MEY_CONTENT_CURATOR_QUEST_ID) {
    const awardId = `${quest.id}:day:${day}`;
    const client = meyMcpService();
    const { data: existing } = await client.from("meyavatar_quest_awards").select("id").eq("user_id", userId).eq("id", awardId).maybeSingle();
    if (!existing) {
      const { data: awards } = await client.from("meyavatar_quest_awards").select("day").eq("user_id", userId).eq("quest_id", quest.id);
      const lastDay = ((awards ?? []) as Array<{ day: string }>).map((a) => a.day).filter(Boolean).sort().at(-1);
      const points = !lastDay ? 1 : (dayDiffDays(lastDay, day) >= 3 ? 2 : 1);
      await markEyeDone(userId, quest.primaryEye, day);
      await bankQuestAwardOnce(userId, quest.id, day, points, awardId);
    }
    const { data, error } = await client.from("meyavatar_quests").update({ done: false, status: "active", updated_at: nowIso() }).eq("user_id", userId).eq("id", questId).select(QUEST_COLS).maybeSingle();
    if (error) throw error;
    return data ? toQuest(data as ServerQuest) : quest;
  }
  if (quest.done) return quest;
  await markEyeDone(userId, quest.primaryEye, day);
  const points = (quest.bonusMarks ?? []).reduce((sum, m) => sum + Math.max(0, Math.floor(m.points)), 0);
  await bankQuestAwardOnce(userId, quest.id, day, points, `${quest.id}:quest`);
  const { data, error } = await meyMcpService().from("meyavatar_quests").update({ done: true, status: "completed", updated_at: nowIso() }).eq("user_id", userId).eq("id", questId).select(QUEST_COLS).maybeSingle();
  if (error) throw error;
  return data ? toQuest(data as ServerQuest) : null;
}

export async function meyMcpUncompleteQuest(userId: string, questId: string, timezone: string | null): Promise<MeyMcpQuestRow | null> {
  const quest = await meyMcpGetQuest(userId, questId);
  if (!quest || quest.multi) return null;
  const client = meyMcpService();
  if (quest.id === MEY_CONTENT_CURATOR_QUEST_ID) {
    const day = meyMcpToday(timezone);
    await client.from("meyavatar_quest_awards").delete().eq("user_id", userId).eq("id", `${quest.id}:day:${day}`);
    const { data, error } = await client.from("meyavatar_quests").update({ done: false, status: "active", updated_at: nowIso() }).eq("user_id", userId).eq("id", questId).select(QUEST_COLS).maybeSingle();
    if (error) throw error;
    return data ? toQuest(data as ServerQuest) : null;
  }
  if (!quest.done) return quest;
  await client.from("meyavatar_quest_awards").delete().eq("user_id", userId).eq("id", `${questId}:quest`);
  const { data, error } = await client.from("meyavatar_quests").update({ done: false, status: "active", updated_at: nowIso() }).eq("user_id", userId).eq("id", questId).select(QUEST_COLS).maybeSingle();
  if (error) throw error;
  return data ? toQuest(data as ServerQuest) : null;
}

// ---------------------------------------------------------------------------
// Manifestations
// ---------------------------------------------------------------------------

export interface MeyMcpManifestationRow extends MeyManifestationData {
  id: string;
  updated_at: string;
}

interface ServerManifestation {
  id: string;
  recipe_id: string;
  name: string;
  eye: string;
  params: Record<string, string>;
  nodes: MeyManifestNode[];
  edges: MeyManifestationData["edges"];
  root_id: string;
  status: string;
  updated_at: string;
}

function toManifestation(row: ServerManifestation): MeyMcpManifestationRow {
  return {
    id: row.id,
    recipeId: row.recipe_id,
    name: row.name,
    eye: row.eye,
    params: row.params ?? {},
    nodes: row.nodes ?? [],
    edges: row.edges ?? [],
    rootId: row.root_id,
    status: row.status === "completed" ? "completed" : "active",
    updated_at: row.updated_at,
  };
}

const MANIFEST_COLS = "id,recipe_id,name,eye,params,nodes,edges,root_id,status,updated_at";

export function meyMcpListRecipes() {
  return Object.values(MEY_MANIFEST_RECIPES).map((recipe) => ({
    id: recipe.id,
    name: recipe.name,
    kicker: recipe.kicker,
    eye: recipe.eye,
    paramFields: recipe.paramFields,
    rootId: recipe.rootId,
    nodes: recipe.nodes.map((n) => ({ id: n.id, label: n.label })),
    edges: recipe.edges,
  }));
}

export async function meyMcpListManifestations(userId: string): Promise<MeyMcpManifestationRow[]> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_manifestations")
    .select(MANIFEST_COLS)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as ServerManifestation[]).map(toManifestation);
}

export async function meyMcpGetManifestation(userId: string, id: string): Promise<MeyMcpManifestationRow | null> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_manifestations")
    .select(MANIFEST_COLS)
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toManifestation(data as ServerManifestation) : null;
}

export interface MeyMcpInstantiateInput {
  recipeId: string;
  params?: Record<string, string>;
  /** Quest to bind a fresh part to (auto-added). */
  questId?: string;
  partName?: string;
  partBonusMarks?: Array<{ element: string; points: number }>;
}

export async function meyMcpInstantiateManifestation(
  userId: string,
  input: MeyMcpInstantiateInput,
): Promise<MeyMcpManifestationRow> {
  const data = instantiateManifestationData(input.recipeId, input.params ?? {});
  if (!data) throw new Error(`Unknown recipe "${input.recipeId}".`);
  const id = `mf-${randomUUID()}`;
  const client = meyMcpService();
  const { data: inserted, error } = await client
    .from("meyavatar_manifestations")
    .insert({
      user_id: userId,
      id,
      recipe_id: data.recipeId,
      name: data.name,
      eye: data.eye,
      params: data.params,
      nodes: data.nodes,
      edges: data.edges,
      root_id: data.rootId,
      status: data.status,
      updated_at: nowIso(),
    })
    .select(MANIFEST_COLS)
    .single();
  if (error) throw error;

  if (input.questId) {
    const quest = await meyMcpGetQuest(userId, input.questId);
    if (quest) {
      let index = quest.parts.length + 1;
      let partId = `${quest.id}-part-${index}`;
      while (quest.parts.some((p) => p.id === partId)) {
        index += 1;
        partId = `${quest.id}-part-${index}`;
      }
      const parts = [
        ...quest.parts,
        {
          id: partId,
          name: input.partName?.trim() || data.params.recipient?.trim() || data.name,
          done: false,
          bonusMarks: input.partBonusMarks ?? [],
          manifestationId: id,
        },
      ];
      const { error: updateError } = await client
        .from("meyavatar_quests")
        .update({ parts, updated_at: nowIso() })
        .eq("user_id", userId)
        .eq("id", quest.id);
      if (updateError) throw updateError;
    }
  }

  return toManifestation(inserted as ServerManifestation);
}

export async function meyMcpSetManifestationNode(
  userId: string,
  id: string,
  nodeId: string,
  mode: MeyManifestNodeMode,
  timezone: string | null,
): Promise<MeyMcpManifestationRow | null> {
  const existing = await meyMcpGetManifestation(userId, id);
  if (!existing) return null;
  const applied = applyManifestNodeState(existing.nodes, existing.rootId, nodeId, mode);
  const { data, error } = await meyMcpService()
    .from("meyavatar_manifestations")
    .update({ nodes: applied.nodes, status: applied.status, updated_at: nowIso() })
    .eq("user_id", userId)
    .eq("id", id)
    .select(MANIFEST_COLS)
    .maybeSingle();
  if (error) throw error;
  const row = data ? toManifestation(data as ServerManifestation) : null;
  // Root transitions converge bound quest parts right now, not on the next ping.
  await evaluateMeyQuestsForUser(userId, meyMcpToday(timezone)).catch(() => {});
  return row;
}

export async function meyMcpSetManifestationParams(
  userId: string,
  id: string,
  params: Record<string, string>,
): Promise<MeyMcpManifestationRow | null> {
  const existing = await meyMcpGetManifestation(userId, id);
  if (!existing) return null;
  const merged = { ...existing.params, ...params };
  const recipe = getMeyManifestRecipe(existing.recipeId);
  const nodes = recipe ? relabelManifestNodes(recipe, existing.nodes, merged) : existing.nodes;
  const name = recipe ? manifestationName(recipe, merged) : existing.name;
  const { data, error } = await meyMcpService()
    .from("meyavatar_manifestations")
    .update({ params: merged, nodes, name, updated_at: nowIso() })
    .eq("user_id", userId)
    .eq("id", id)
    .select(MANIFEST_COLS)
    .maybeSingle();
  if (error) throw error;
  return data ? toManifestation(data as ServerManifestation) : null;
}

export async function meyMcpDeleteManifestation(userId: string, id: string): Promise<boolean> {
  const { data, error } = await meyMcpService()
    .from("meyavatar_manifestations")
    .delete()
    .eq("user_id", userId)
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** Re-export for tool handlers needing root state. */
export { isRootCompleted };
