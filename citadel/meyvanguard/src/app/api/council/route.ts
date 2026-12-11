import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

/**
 * Council mutations — the session identifies the hero; every write
 * lands in Supabase (delegations with revoke history, votes upserted
 * per issue). RLS additionally scopes rows to their owner.
 *
 * Body:
 *  { action: "delegate", mode: "self"|"hero"|"ai", delegateHeroId?, aiProxy?, topic? }
 *  { action: "revoke" }                       → undelegate (hold own vote)
 *  { action: "vote", issueSlug, choice: "for"|"against"|null }  (null clears)
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const topic = typeof body.topic === "string" && body.topic ? body.topic : "general";

  if (body.action === "delegate" || body.action === "revoke") {
    const mode = body.action === "revoke" ? "self" : body.mode;
    if (!["self", "hero", "ai"].includes(mode)) {
      return NextResponse.json({ error: "Unknown delegation mode." }, { status: 400 });
    }
    // Revoke the active delegation for this topic, then record the new one.
    const { error: revokeError } = await sb
      .from("meyvanguard_delegations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("hero_id", hero.heroId)
      .eq("topic", topic)
      .is("revoked_at", null);
    if (revokeError) return NextResponse.json({ error: revokeError.message }, { status: 400 });

    if (mode !== "self") {
      const row: { hero_id: string; mode: string; delegate_hero_id: string | null; ai_proxy: string | null; topic: string } =
        mode === "hero"
          ? { hero_id: hero.heroId, mode, delegate_hero_id: String(body.delegateHeroId ?? ""), ai_proxy: null, topic }
          : { hero_id: hero.heroId, mode, delegate_hero_id: null, ai_proxy: String(body.aiProxy ?? "steward"), topic };
      if (mode === "hero" && !body.delegateHeroId) {
        return NextResponse.json({ error: "Pick a hero to follow." }, { status: 400 });
      }
      const { error } = await sb.from("meyvanguard_delegations").insert(row);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    } else {
      const { error } = await sb
        .from("meyvanguard_delegations")
        .insert({ hero_id: hero.heroId, mode: "self", delegate_hero_id: null, ai_proxy: null, topic });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "vote") {
    const { data: issue } = await sb
      .from("meyvanguard_issues")
      .select("id")
      .eq("slug", String(body.issueSlug ?? ""))
      .maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    if (body.choice === null) {
      const { error } = await sb
        .from("meyvanguard_votes")
        .delete()
        .eq("hero_id", hero.heroId)
        .eq("issue_id", issue.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }
    if (body.choice !== "for" && body.choice !== "against") {
      return NextResponse.json({ error: "Choice must be for or against." }, { status: 400 });
    }
    const { error } = await sb
      .from("meyvanguard_votes")
      .upsert(
        { hero_id: hero.heroId, issue_id: issue.id, choice: body.choice, updated_at: new Date().toISOString() },
        { onConflict: "hero_id,issue_id" },
      );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
