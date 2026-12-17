import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { evaluateBadges } from "@/lib/badges";

/**
 * Alliance network mutations:
 *  { action: "found", name, wardId?, purpose? }
 *    → threshold-free per the constitution: immediate active agency,
 *      founder recorded, diagram position derived from the ring.
 *  { action: "apply-private", name, purpose?, allianceId? }
 *    → Private Agency (applicant) + optional alliance application row.
 *  { action: "campaign", title, purpose?, allianceId?, agencyId? }
 */

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "agency";
}

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  async function ringPosition(): Promise<{ x: number; y: number }> {
    const { count } = await sb.from("meyvanguard_agencies").select("id", { count: "exact", head: true });
    const n = count ?? 0;
    const angle = n * 2.39996; // golden-angle-ish spread on the ellipse
    return {
      x: Math.min(370, Math.max(36, Math.round(200 + 158 * Math.cos(angle)))),
      y: Math.min(330, Math.max(36, Math.round(180 + 140 * Math.sin(angle)))),
    };
  }

  if (body.action === "found" || body.action === "apply-private") {
    const name = String(body.name ?? "").trim();
    if (name.length < 3) return NextResponse.json({ error: "Name the agency — three characters at least." }, { status: 400 });
    const { x, y } = await ringPosition();
    const isPrivate = body.action === "apply-private";
    const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: created, error } = await sb.from("meyvanguard_agencies").insert({
      slug,
      name: name.slice(0, 120),
      ward_id: isPrivate ? null : (typeof body.wardId === "string" && body.wardId ? body.wardId : hero.wardId),
      founder_hero_id: hero.heroId,
      kind: isPrivate ? "private" : "ward",
      status: isPrivate ? "applicant" : "active",
      purpose: String(body.purpose ?? "").trim().slice(0, 500),
      province: String(body.province ?? hero.province ?? "").trim().slice(0, 80),
      city: String(body.city ?? hero.city ?? "").trim().slice(0, 80),
      suburb: String(body.suburb ?? hero.suburb ?? "").trim().slice(0, 80),
      charter_version: "core-v1",
      x, y,
    }).select("id").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The agency didn't take root." }, { status: 400 });
    if (isPrivate && typeof body.allianceId === "string" && body.allianceId) {
      await sb.from("meyvanguard_alliance_members").insert({
        alliance_id: body.allianceId,
        agency_id: created.id,
        status: "applicant",
        requested_by: hero.heroId,
      });
    }
    if (!isPrivate) await evaluateBadges(sb, hero.heroId);
    return NextResponse.json({ ok: true, id: created.id, status: isPrivate ? "applicant" : "active" });
  }

  if (body.action === "campaign") {
    const title = String(body.title ?? "").trim();
    if (title.length < 3) return NextResponse.json({ error: "Name the campaign." }, { status: 400 });
    const { data: created, error } = await sb.from("meyvanguard_campaigns").insert({
      title: title.slice(0, 200),
      purpose: String(body.purpose ?? "").trim().slice(0, 500),
      alliance_id: typeof body.allianceId === "string" && body.allianceId ? body.allianceId : null,
      agency_id: typeof body.agencyId === "string" && body.agencyId ? body.agencyId : null,
      host_hero_id: hero.heroId,
    }).select("id").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The campaign didn't open." }, { status: 400 });
    return NextResponse.json({ ok: true, id: created.id });
  }

  if (body.action === "post") {
    const allianceId = String(body.allianceId ?? "");
    const postBody = String(body.body ?? "").trim();
    if (!allianceId || postBody.length < 1) return NextResponse.json({ error: "Say something worth recording." }, { status: 400 });
    const { error } = await sb.from("meyvanguard_alliance_posts")
      .insert({ alliance_id: allianceId, hero_id: hero.heroId, body: postBody.slice(0, 2000) });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
