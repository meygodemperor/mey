import { NextResponse, type NextRequest } from "next/server";
import { mint, sessionHero, svc } from "@/lib/server-mutations";
import { LOGGED_DEED_POINTS } from "@/lib/impact";

/**
 * POST /api/deeds — log a deed. The photo is either an uploaded object in
 * the meyheroix-deeds bucket (photo_url) or a Commons keyword resolved live
 * server-side at read time. Logging a deed with proof mints LOGGED_DEED_POINTS
 * (deed_verified) — the ledger is the only score.
 */
export async function POST(request: NextRequest) {
  const who = await sessionHero();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const title = String(body.title ?? "").trim().slice(0, 140);
  const story = String(body.story ?? "").trim().slice(0, 2000);
  const category = String(body.category ?? "Community").trim().slice(0, 40) || "Community";
  const commonsQuery = String(body.commons_query ?? "").trim().slice(0, 120);
  const photoUrl = String(body.photo_url ?? "").trim().slice(0, 1000);
  if (!title || !story) {
    return NextResponse.json({ error: "title and story required" }, { status: 400 });
  }
  if (!commonsQuery && !photoUrl) {
    return NextResponse.json({ error: "add a photo keyword or upload a photo" }, { status: 400 });
  }
  const sb = svc();
  const { data: deed, error } = await sb
    .from("meyheroix_deeds")
    .insert({
      hero_id: who.hero.id,
      title,
      story,
      category,
      impact_points: LOGGED_DEED_POINTS,
      photo_source: photoUrl ? "upload" : "commons",
      photo_url: photoUrl || null,
      commons_query: commonsQuery,
    })
    .select("id")
    .single();
  if (error || !deed) {
    return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 500 });
  }
  const deedId = (deed as { id: string }).id;
  await mint(who.hero.id, "deed_verified", LOGGED_DEED_POINTS, "deed", deedId, null, title);
  return NextResponse.json({ ok: true, deed_id: deedId });
}
