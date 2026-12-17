import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { runTick, simRunKey, tickInputsFor } from "@/lib/simulate";
import type { MissionPhase, Part, World } from "@/lib/board-types";

/**
 * POST /api/simulations — run one deterministic tick.
 *
 * The server loads the design composition, parts, world dossier and
 * mission phase plan under RLS, recomputes the tick with the pure engine,
 * and upserts on (owner_id, run_key): replaying tick N returns the
 * identical row. The client never supplies outputs.
 */
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const designId = String(body.design_id ?? "");
  const worldId = String(body.world_id ?? "");
  const missionIdRaw = body.mission_id ? String(body.mission_id) : null;
  const tick = Math.trunc(Number(body.tick_no));
  if (!UUID_RE.test(designId) || !UUID_RE.test(worldId) || (missionIdRaw !== null && !UUID_RE.test(missionIdRaw))) {
    return NextResponse.json({ error: "bad ids" }, { status: 400 });
  }
  if (!Number.isFinite(tick) || tick < 1 || tick > 99999) {
    return NextResponse.json({ error: "tick_no must be 1..99999" }, { status: 400 });
  }

  const [{ data: design }, { data: world }, { data: composition }, { data: parts }] = await Promise.all([
    session.from("meygalaxy_designs").select("id").eq("id", designId).maybeSingle(),
    session.from("meygalaxy_worlds").select("*").eq("id", worldId).maybeSingle(),
    session.from("meygalaxy_design_parts").select("part_id,qty").eq("design_id", designId),
    session.from("meygalaxy_parts").select("*").eq("owner_id", auth.user.id),
  ]);
  if (!design) return NextResponse.json({ error: "design not found" }, { status: 404 });
  if (!world) return NextResponse.json({ error: "world not found" }, { status: 404 });

  let phases: MissionPhase[] = [];
  if (missionIdRaw) {
    const { data: mission } = await session
      .from("meygalaxy_missions")
      .select("id")
      .eq("id", missionIdRaw)
      .maybeSingle();
    if (!mission) return NextResponse.json({ error: "mission not found" }, { status: 404 });
    const { data } = await session
      .from("meygalaxy_mission_phases")
      .select("*")
      .eq("mission_id", missionIdRaw)
      .order("seq");
    phases = (data ?? []) as MissionPhase[];
  }

  const inputs = tickInputsFor({
    tick,
    parts: (parts ?? []) as Part[],
    composition: composition ?? [],
    world: world as World,
    phases,
  });
  const outputs = runTick(inputs);
  const runKey = simRunKey(missionIdRaw, designId, tick);

  const { data, error } = await session
    .from("meygalaxy_simulations")
    .upsert(
      {
        owner_id: auth.user.id,
        mission_id: missionIdRaw,
        design_id: designId,
        world_id: worldId,
        tick_no: tick,
        run_key: runKey,
        inputs,
        outputs,
      },
      { onConflict: "owner_id,run_key" },
    )
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ simulation: data });
}
