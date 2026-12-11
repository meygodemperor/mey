import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

/**
 * Sword console mutations:
 *  { action: "read", id }        → mark one notification read
 *  { action: "read-all" }        → mark all mine read
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  if (body.action === "read" || body.action === "read-all") {
    let q = sb.from("meyvanguard_notifications").update({ read_at: new Date().toISOString() })
      .eq("recipient_hero_id", hero.heroId).is("read_at", null);
    if (body.action === "read") q = q.eq("id", String(body.id ?? ""));
    const { error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
