import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

/**
 * Account mutations (PLAN P3/P10):
 *  { action: "complete-profile", birthYear?, province?, city?, suburb?,
 *    publicBio?, showHandleOnly?, name?, handle? }
 *  { action: "export" }    → JSON dump of the hero's own record (POPIA)
 *  { action: "delete-me" } → removes the hero row (cascades their data);
 *                            the client then signs out.
 */

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  if (body.action === "complete-profile") {
    const patch: Record<string, unknown> = {};
    if (body.birthYear !== undefined) {
      const year = body.birthYear === null ? null : Number(body.birthYear);
      if (year !== null && (!Number.isFinite(year) || year < 1900 || year > 2100)) {
        return NextResponse.json({ error: "Birth year looks off — use the year only." }, { status: 400 });
      }
      if (year !== null && new Date().getFullYear() - year < 14) {
        return NextResponse.json({ error: "MeyVanguard heroes are 14 or older." }, { status: 400 });
      }
      patch.birth_year = year;
    }
    for (const [key, col, max] of [
      ["province", "province", 80], ["city", "city", 80], ["suburb", "suburb", 80],
      ["publicBio", "public_bio", 280], ["name", "name", 80], ["handle", "handle", 40],
    ] as const) {
      if (typeof body[key] === "string") patch[col] = (body[key] as string).trim().slice(0, max);
    }
    if (typeof body.showHandleOnly === "boolean") patch.show_handle_only = body.showHandleOnly;
    if (Object.keys(patch).length === 0) return NextResponse.json({ ok: true });
    const { error } = await sb.from("meyvanguard_heroes").update(patch).eq("id", hero.heroId);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }

  if (body.action === "export") {
    const [heroRow, votes, delegations, acts, opportunities, responders, progress] = await Promise.all([
      sb.from("meyvanguard_heroes").select("*").eq("id", hero.heroId).maybeSingle(),
      sb.from("meyvanguard_votes").select("choice, cast_via, weight, created_at, meyvanguard_issues(slug, title)").eq("hero_id", hero.heroId),
      sb.from("meyvanguard_delegations").select("*").eq("hero_id", hero.heroId),
      sb.from("meyvanguard_actions").select("title, kind, status, points, created_at").eq("hero_id", hero.heroId),
      sb.from("meyvanguard_opportunities").select("title, kind, status, created_at").eq("requester_hero_id", hero.heroId),
      sb.from("meyvanguard_opportunity_responders").select("role, joined_at, meyvanguard_opportunities(title)").eq("hero_id", hero.heroId),
      sb.from("meyvanguard_academy_progress").select("*").eq("hero_id", hero.heroId),
    ]);
    return NextResponse.json({
      ok: true,
      exportedAt: new Date().toISOString(),
      profile: heroRow.data ?? null,
      votes: votes.data ?? [],
      delegations: delegations.data ?? [],
      acts: acts.data ?? [],
      opportunitiesRequested: opportunities.data ?? [],
      opportunitiesAnswered: responders.data ?? [],
      academyProgress: progress.data ?? [],
    });
  }

  if (body.action === "delete-me") {
    const { error } = await sb.from("meyvanguard_heroes").delete().eq("id", hero.heroId);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
