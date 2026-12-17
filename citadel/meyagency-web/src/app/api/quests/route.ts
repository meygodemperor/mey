import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/**
 * POST /api/quests — publish a quest (with objectives) into a world the
 * caller owns. Reward points mint to the completing hero at settlement.
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to publish a quest" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    world_id?: string;
    title?: string;
    brief?: string;
    place?: string;
    lat?: number | null;
    lng?: number | null;
    reward_points?: number;
    commons_query?: string;
    objectives?: string[];
  };
  const worldId = body.world_id ?? "";
  const title = (body.title ?? "").trim();
  if (!worldId || !title) {
    return NextResponse.json({ error: "world and quest title are required" }, { status: 400 });
  }
  const { data: world } = await svc()
    .from("meyagency_worlds")
    .select("id,owner_id")
    .eq("id", worldId)
    .maybeSingle();
  if (!world) return NextResponse.json({ error: "world not found" }, { status: 404 });
  if (world.owner_id !== me.profile.id) {
    return NextResponse.json({ error: "only the world owner can publish quests into it" }, { status: 403 });
  }
  const reward = Math.min(500, Math.max(5, Math.trunc(body.reward_points ?? 50) || 50));
  const { data: quest, error } = await svc()
    .from("meyagency_quests")
    .insert({
      world_id: worldId,
      owner_id: me.profile.id,
      title: title.slice(0, 160),
      brief: (body.brief ?? "").trim().slice(0, 2000),
      place: (body.place ?? "").trim().slice(0, 200),
      lat: typeof body.lat === "number" && Number.isFinite(body.lat) ? body.lat : null,
      lng: typeof body.lng === "number" && Number.isFinite(body.lng) ? body.lng : null,
      reward_points: reward,
      commons_query: (body.commons_query ?? "").trim().slice(0, 120),
      client_op_id: crypto.randomUUID(),
    })
    .select("*")
    .single();
  if (error || !quest) {
    return NextResponse.json({ error: error?.message ?? "quest was not created" }, { status: 500 });
  }
  const labels = (body.objectives ?? []).map((o) => o.trim()).filter(Boolean).slice(0, 12);
  if (labels.length) {
    await svc().from("meyagency_objectives").insert(
      labels.map((label, i) => ({ quest_id: quest.id, label: label.slice(0, 200), sort: i + 1 })),
    );
  }
  return NextResponse.json({ quest });
}
