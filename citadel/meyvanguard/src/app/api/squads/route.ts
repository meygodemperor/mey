import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

/**
 * Squad-up toggle — signed-in heroes join/leave a squad. Joining
 * inserts a meyvanguard_squad_signups row (unique per hero+squad);
 * leaving deletes it. Board counts derive from the rows.
 * Body: { squadId }
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const squadId = typeof body?.squadId === "string" ? body.squadId : "";
  if (!squadId) return NextResponse.json({ error: "Missing squad." }, { status: 400 });

  const sb = await createServerSupabaseClient();
  const { data: existing } = await sb
    .from("meyvanguard_squad_signups")
    .select("id")
    .eq("squad_id", squadId)
    .eq("hero_id", hero.heroId)
    .maybeSingle();
  if (existing) {
    const { error } = await sb.from("meyvanguard_squad_signups").delete().eq("id", existing.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, mine: false });
  }
  const { error } = await sb.from("meyvanguard_squad_signups").insert({ squad_id: squadId, hero_id: hero.heroId });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, mine: true });
}
