import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { PART_KINDS, type PartKind } from "@/lib/board-types";

/** POST /api/parts — add a part to the signed-in seat's own catalogue. */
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
  const name = String(body.name ?? "").trim();
  const kind = String(body.kind ?? "") as PartKind;
  const mass = Number(body.mass_kg);
  if (!name || name.length > 120) return NextResponse.json({ error: "name required" }, { status: 400 });
  if (!PART_KINDS.includes(kind)) return NextResponse.json({ error: "bad kind" }, { status: 400 });
  if (!Number.isFinite(mass) || mass <= 0) return NextResponse.json({ error: "mass_kg must be > 0" }, { status: 400 });
  const nonNeg = (v: unknown) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const power = nonNeg(body.power_w);
  const compute = nonNeg(body.compute_gflops);
  const cost = nonNeg(body.cost_units);
  if (power === null || compute === null || cost === null) {
    return NextResponse.json({ error: "power/compute/cost must be ≥ 0" }, { status: 400 });
  }

  const { data, error } = await session
    .from("meygalaxy_parts")
    .insert({
      owner_id: auth.user.id,
      name,
      kind,
      mass_kg: mass,
      power_w: power,
      compute_gflops: compute,
      cost_units: cost,
      notes: String(body.notes ?? "").trim().slice(0, 2000),
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ part: data });
}
