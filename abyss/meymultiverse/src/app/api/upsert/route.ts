/**
 * POST /api/upsert {store, row} — the validating write path for every
 * synced store. The offline flush lands here; editors write, viewers are
 * rejected server-side, and grants are composer-gated: an overdrawing
 * purchase is refused with the derived overage, never stored.
 */
import { STORE_TABLES } from "@/lib/board-types";
import { computeComposer, sanitizeTiers } from "@/lib/composer";
import { jsonError, logActivity, membershipOf, roleAtLeast, sanitizeRow, sessionUser } from "@/lib/server";

export const runtime = "nodejs";

const WRITABLE = new Set([
  "entries", "characters", "powers", "grants", "relationships",
  "planes", "places", "calendar", "events", "issues",
]);

export async function POST(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;

  let body: { store?: string; row?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON {store, row}.");
  }
  const store = body.store ?? "";
  if (!WRITABLE.has(store) || !body.row) return jsonError(400, "Unknown store.");

  const clean = sanitizeRow(store, body.row);
  if (!clean) return jsonError(400, "Row failed validation.");
  // Server stamps receipt time: last-synced wins per row, and card
  // staleness (rendered vs character updated_at) can actually move.
  clean.updated_at = new Date().toISOString();
  const workspaceId = clean.workspace_id as string;

  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!roleAtLeast(role, "editor")) return jsonError(403, "Editors and owners can write in this workspace.");

  if (store === "powers") clean.tiers = sanitizeTiers(clean.tiers);

  // Composer gate (grants): re-derive server-side before any write.
  if (store === "grants") {
    const characterId = clean.character_id as string;
    const powerId = clean.power_id as string;
    const tierIndex = clean.tier_index as number;
    const [{ data: ws }, { data: power }, { data: existing }] = await Promise.all([
      supabase.from("meymultiverse_workspaces").select("points_pool").eq("id", workspaceId).single(),
      supabase.from("meymultiverse_powers").select("id,name,tiers").eq("id", powerId).eq("workspace_id", workspaceId).maybeSingle(),
      supabase.from("meymultiverse_grants").select("power_id,tier_index").eq("character_id", characterId).eq("workspace_id", workspaceId),
    ]);
    if (!ws) return jsonError(404, "Workspace not found.");
    if (!power) return jsonError(400, "Power not found in this workspace.");
    const tiers = sanitizeTiers(power.tiers);
    if (tierIndex >= tiers.length) return jsonError(400, "That tier does not exist on the power.");
    const { data: allPowers } = await supabase
      .from("meymultiverse_powers").select("id,name,tiers").eq("workspace_id", workspaceId);
    const candRows = (existing ?? []).filter((g) => g.power_id !== powerId);
    const totals = computeComposer(Number(ws.points_pool), allPowers ?? [], [...candRows, { power_id: powerId, tier_index: tierIndex }]);
    if (totals.overdrawn) {
      return jsonError(422, `Over pool by ${totals.overage} PTS — spent would be ${totals.spent} of ${totals.pool} PTS.`, {
        overage: totals.overage, spent: totals.spent, pool: totals.pool,
      });
    }
  }

  const table = STORE_TABLES[store as keyof typeof STORE_TABLES];
  // Events may be written before their rows exist in a fresh mirror; plain upsert is FK-checked by Postgres.
  const { data, error } = await supabase.from(table).upsert(clean).select().single();
  if (error) return jsonError(400, error.message);
  await logActivity(workspaceId, user, `edited ${store}`, String(clean.title ?? clean.name ?? clean.id));
  return Response.json({ row: data });
}
