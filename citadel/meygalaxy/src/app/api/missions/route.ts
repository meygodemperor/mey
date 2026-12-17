import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { PHASE_KINDS, type PhaseKind } from "@/lib/board-types";

/** POST /api/missions — create a mission plan, or append a build-out phase. */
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
  const action = String(body.action ?? "create");

  if (action === "create") {
    const name = String(body.name ?? "").trim();
    const designId = String(body.design_id ?? "");
    const worldId = String(body.world_id ?? "");
    if (!name || name.length > 160) return NextResponse.json({ error: "name required" }, { status: 400 });
    if (!UUID_RE.test(designId) || !UUID_RE.test(worldId)) return NextResponse.json({ error: "bad ids" }, { status: 400 });
    const { data, error } = await session
      .from("meygalaxy_missions")
      .insert({
        owner_id: auth.user.id,
        name,
        design_id: designId,
        world_id: worldId,
        status: "planning",
        notes: String(body.notes ?? "").trim().slice(0, 2000),
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ mission: data });
  }

  if (action === "phase-add") {
    const missionId = String(body.mission_id ?? "");
    const phase = String(body.phase ?? "") as PhaseKind;
    const duration = Math.trunc(Number(body.duration_ticks));
    if (!UUID_RE.test(missionId)) return NextResponse.json({ error: "bad mission_id" }, { status: 400 });
    if (!PHASE_KINDS.includes(phase)) return NextResponse.json({ error: "bad phase" }, { status: 400 });
    if (!Number.isFinite(duration) || duration < 1 || duration > 9999) {
      return NextResponse.json({ error: "duration_ticks must be 1..9999" }, { status: 400 });
    }
    const { data: mission } = await session.from("meygalaxy_missions").select("id").eq("id", missionId).maybeSingle();
    if (!mission) return NextResponse.json({ error: "mission not found" }, { status: 404 });
    const { data: phases } = await session
      .from("meygalaxy_mission_phases")
      .select("seq")
      .eq("mission_id", missionId)
      .order("seq", { ascending: false })
      .limit(1);
    const seq = (phases?.[0]?.seq ?? 0) + 1;
    const { data, error } = await session
      .from("meygalaxy_mission_phases")
      .insert({
        owner_id: auth.user.id,
        mission_id: missionId,
        seq,
        phase,
        label: String(body.label ?? "").trim().slice(0, 200),
        duration_ticks: duration,
        notes: String(body.notes ?? "").trim().slice(0, 2000),
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ phase: data });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
