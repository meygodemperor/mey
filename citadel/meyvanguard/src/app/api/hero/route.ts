import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { KIND_POINTS, ACT_QUORUM } from "@/lib/rank";
import { evaluateBadges } from "@/lib/badges";
import { notify } from "@/lib/notify";

/**
 * Hero mutations:
 *  { action: "profile", displayName?, wardId?, corps?, skill?, lookingFor?, openToSquad?, avatarPath? }
 *  { action: "log-act", title, kind, wardId?, tags?, detail?, campaignId? }
 *      → pending act; points auto-proposed by kind server-side.
 *  { action: "endorse", actionId }
 *      → distinct-neighbour endorsement (never the author, one per
 *        hero); at quorum the act verifies and points mint.
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  if (body.action === "profile") {
    const patch: Record<string, unknown> = {};
    if (typeof body.displayName === "string" && body.displayName.trim()) patch.display_name = body.displayName.trim().slice(0, 80);
    if (body.wardId === null || typeof body.wardId === "string") patch.ward_id = body.wardId || null;
    if (typeof body.corps === "string") patch.corps = body.corps.slice(0, 40);
    if (typeof body.skill === "string") patch.skill = body.skill.trim().slice(0, 200);
    if (typeof body.lookingFor === "string") patch.looking_for = body.lookingFor.trim().slice(0, 200);
    if (typeof body.openToSquad === "boolean") patch.open_to_squad = body.openToSquad;
    if (typeof body.avatarPath === "string" && body.avatarPath) patch.avatar_path = body.avatarPath.slice(0, 300);
    if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to save." }, { status: 400 });
    if (patch.ward_id) {
      const { data: ward } = await sb.from("meyvanguard_wards").select("id").eq("id", patch.ward_id).maybeSingle();
      if (!ward) return NextResponse.json({ error: "Unknown ward." }, { status: 400 });
    }
    const { error } = await sb.from("meyvanguard_heroes").update(patch).eq("id", hero.heroId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "log-act") {
    const title = String(body.title ?? "").trim();
    const kind = String(body.kind ?? "other");
    if (title.length < 3) return NextResponse.json({ error: "Name the act — three characters at least." }, { status: 400 });
    if (!(kind in KIND_POINTS)) return NextResponse.json({ error: "Unknown act kind." }, { status: 400 });
    const tags = Array.isArray(body.tags)
      ? (body.tags as unknown[]).map((t: unknown) => String(t).trim().toLowerCase().slice(0, 24)).filter(Boolean).slice(0, 6)
      : [];
    const wardId = typeof body.wardId === "string" && body.wardId ? body.wardId : hero.wardId;
    const { data: created, error } = await sb
      .from("meyvanguard_actions")
      .insert({
        hero_id: hero.heroId,
        ward_id: wardId,
        campaign_id: typeof body.campaignId === "string" && body.campaignId ? body.campaignId : null,
        title: title.slice(0, 200),
        kind,
        detail: String(body.detail ?? "").trim().slice(0, 1000),
        tags,
        points: KIND_POINTS[kind],
        status: "pending",
        quorum: ACT_QUORUM,
      })
      .select("id")
      .maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The act didn't log." }, { status: 400 });
    return NextResponse.json({ ok: true, id: created.id, points: KIND_POINTS[kind] });
  }

  if (body.action === "endorse") {
    const actionId = String(body.actionId ?? "");
    if (!actionId) return NextResponse.json({ error: "Missing act." }, { status: 400 });
    const { data: act } = await sb
      .from("meyvanguard_actions")
      .select("id, hero_id, title, points, quorum, status")
      .eq("id", actionId)
      .maybeSingle();
    if (!act) return NextResponse.json({ error: "Unknown act." }, { status: 404 });
    if (act.hero_id === hero.heroId) {
      return NextResponse.json({ error: "Neighbours endorse your acts — you can't endorse your own." }, { status: 403 });
    }
    if (act.status !== "pending") {
      return NextResponse.json({ error: "That act is already settled." }, { status: 409 });
    }
    const { error: insertError } = await sb
      .from("meyvanguard_action_endorsements")
      .insert({ action_id: act.id, hero_id: hero.heroId });
    const alreadyEndorsed = !!insertError && (insertError.code === "23505" || insertError.message.includes("already"));
    if (insertError && !alreadyEndorsed) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }
    const { count } = await sb
      .from("meyvanguard_action_endorsements")
      .select("id", { count: "exact", head: true })
      .eq("action_id", act.id);
    const endorsements = count ?? 0;
    if (!alreadyEndorsed) {
      await notify(act.hero_id, "act-endorsed", `${hero.displayName} endorsed “${act.title}” (${endorsements}/${act.quorum})`, "/hero", hero.heroId);
    }
    if (endorsements >= act.quorum) {
      // Verification stamps server-side: the endorser is not the act's
      // owner, so the owner-scoped RLS update would silently no-op.
      const admin = createServiceSupabaseClient();
      const { data: verified } = await admin
        .from("meyvanguard_actions")
        .update({ status: "verified", verified_at: new Date().toISOString() })
        .eq("id", act.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (verified) {
        await admin.from("meyvanguard_points_ledger").insert({
          hero_id: act.hero_id,
          action_id: act.id,
          points: act.points,
        });
        await evaluateBadges(admin, act.hero_id);
        await notify(act.hero_id, "act-verified", `Verified: “${act.title}” — ${act.points} points minted at quorum.`, "/hero", hero.heroId);
      }
    }
    return NextResponse.json({ ok: true, endorsements, quorum: act.quorum, verified: endorsements >= act.quorum, alreadyEndorsed });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
