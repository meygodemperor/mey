import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { GUIDES } from "@/lib/academy-content";

/**
 * Academy guide progress (PLAN §5.4/§10.3) — @meymatrix/academy content,
 * app-prefixed progress, no gating anywhere:
 *  { action: "mark", guideId, read?: boolean, completed?: boolean }
 */

const KNOWN = new Set(GUIDES.map((g) => g.id));

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  if (body.action === "mark") {
    const guideId = String(body.guideId ?? "");
    if (!KNOWN.has(guideId)) return NextResponse.json({ error: "Unknown guide." }, { status: 404 });
    const now = new Date().toISOString();
    const { data: existing } = await sb.from("meyvanguard_academy_progress")
      .select("read_at, completed_at").eq("hero_id", hero.heroId).eq("guide_id", guideId).maybeSingle();
    const patch: Record<string, unknown> = {};
    if (body.completed === true) { patch.completed_at = now; patch.read_at = existing?.read_at ?? now; }
    else if (body.read === true) { patch.read_at = existing?.read_at ?? now; }
    else if (body.completed === false) { patch.completed_at = null; }
    else if (body.read === false) { patch.read_at = null; patch.completed_at = null; }
    else return NextResponse.json({ error: "Nothing to mark." }, { status: 400 });
    const { error } = await sb.from("meyvanguard_academy_progress").upsert(
      { hero_id: hero.heroId, guide_id: guideId, ...patch },
      { onConflict: "hero_id,guide_id" },
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
