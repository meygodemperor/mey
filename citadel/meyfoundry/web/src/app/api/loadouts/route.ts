import { NextResponse } from "next/server";
import { profileDb, sessionProfile } from "@/lib/session";
import type { LoadoutSlot } from "@/lib/board-types";

/**
 * Loadout planner mutations: create a loadout for a hero (yourself, or
 * any hero when you are the forgemaster), assign catalogue items to
 * slots, unassign. Service-client writes after session + ownership
 * checks here; RLS remains the second wall.
 */

const SLOTS: LoadoutSlot[] = ["worn", "carried", "stowed"];

export async function POST(request: Request) {
  const session = await sessionProfile();
  if (!session) {
    return NextResponse.json({ error: "Sign in to plan loadouts." }, { status: 401 });
  }
  const me = session.profile;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const db = await profileDb();

  if (body.action === "create") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const heroId =
      typeof body.hero_profile_id === "string" && body.hero_profile_id ? body.hero_profile_id : me.id;
    if (!name) return NextResponse.json({ error: "Name the loadout." }, { status: 400 });
    if (heroId !== me.id && me.role !== "forgemaster") {
      return NextResponse.json({ error: "You can only build loadouts for yourself." }, { status: 403 });
    }
    const { data, error } = await db
      .from("meyfoundry_loadouts")
      .insert({
        hero_profile_id: heroId,
        created_by: me.id,
        name,
        note: typeof body.note === "string" ? body.note : "",
      })
      .select("id")
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ id: data?.id });
  }

  if (body.action === "assign" || body.action === "unassign") {
    const loadoutId = typeof body.loadout_id === "string" ? body.loadout_id : "";
    if (!loadoutId) return NextResponse.json({ error: "Pick a loadout." }, { status: 400 });
    const { data: loadout } = await db
      .from("meyfoundry_loadouts")
      .select("id, hero_profile_id")
      .eq("id", loadoutId)
      .maybeSingle();
    if (!loadout) return NextResponse.json({ error: "Loadout not found." }, { status: 404 });
    if (loadout.hero_profile_id !== me.id && me.role !== "forgemaster") {
      return NextResponse.json({ error: "That loadout belongs to another hero." }, { status: 403 });
    }
    if (body.action === "unassign") {
      const linkId = typeof body.loadout_item_id === "string" ? body.loadout_item_id : "";
      if (!linkId) return NextResponse.json({ error: "Pick the item to remove." }, { status: 400 });
      const { error } = await db
        .from("meyfoundry_loadout_items")
        .delete()
        .eq("id", linkId)
        .eq("loadout_id", loadoutId);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }
    const itemId = typeof body.item_id === "string" ? body.item_id : "";
    const slot = SLOTS.includes(body.slot as LoadoutSlot) ? (body.slot as LoadoutSlot) : "carried";
    const qty = Math.max(1, Math.trunc(Number(body.qty) || 1));
    if (!itemId) return NextResponse.json({ error: "Pick a catalogue item." }, { status: 400 });
    const { error } = await db.from("meyfoundry_loadout_items").insert({
      loadout_id: loadoutId,
      item_id: itemId,
      slot,
      qty,
      assigned_by: me.id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
