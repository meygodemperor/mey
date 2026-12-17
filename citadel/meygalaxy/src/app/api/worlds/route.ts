import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/worlds — add a user-entered dossier to the library.
 * User rows are labelled as such (source = the seat that entered them);
 * catalogue rows are the JPL SBDB snapshot and are never written here.
 */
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
  if (!name || name.length > 120) return NextResponse.json({ error: "name required" }, { status: 400 });
  const num = (v: unknown): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "world";
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;

  const { data, error } = await session
    .from("meygalaxy_worlds")
    .insert({
      slug,
      name,
      kind: "user",
      designation: String(body.designation ?? "").trim() || null,
      class: String(body.class ?? "").trim() || null,
      diameter_km: num(body.diameter_km),
      density_g_cm3: num(body.density_g_cm3),
      abs_mag_h: num(body.abs_mag_h),
      albedo: num(body.albedo),
      rotation_h: num(body.rotation_h),
      orbit_period_d: num(body.orbit_period_d),
      semimajor_au: num(body.semimajor_au),
      eccentricity: num(body.eccentricity),
      inclination_deg: num(body.inclination_deg),
      source: "User-entered dossier (entered in the MeyGalaxy seat)",
      source_fetched_on: null,
      source_ref: null,
      owner_id: auth.user.id,
      notes: String(body.notes ?? "").trim().slice(0, 2000),
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ world: data });
}
