import { NextResponse, type NextRequest } from "next/server";
import { sessionHero, svc } from "@/lib/session";

/**
 * Squad membership: { action: "join" | "leave", squad_id } — persisted
 * signup rows, one per hero+squad (replays are harmless).
 */
export async function POST(request: NextRequest) {
  const session = await sessionHero();
  if (!session) return NextResponse.json({ error: "Sign in to join a squad." }, { status: 401 });
  const hero = session.hero;
  const body = await request.json().catch(() => null);
  const squadId = String(body?.squad_id ?? "");
  if (!squadId) return NextResponse.json({ error: "Missing squad." }, { status: 400 });

  const { data: squad } = await svc()
    .from("meyhero_squads")
    .select("id")
    .eq("id", squadId)
    .maybeSingle();
  if (!squad) return NextResponse.json({ error: "Unknown squad." }, { status: 404 });

  if (body.action === "join") {
    const { error } = await svc()
      .from("meyhero_squad_signups")
      .insert({ squad_id: squadId, hero_id: hero.id });
    if (error && error.code !== "23505") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, joined: true });
  }
  if (body.action === "leave") {
    const { error } = await svc()
      .from("meyhero_squad_signups")
      .delete()
      .eq("squad_id", squadId)
      .eq("hero_id", hero.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, joined: false });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
