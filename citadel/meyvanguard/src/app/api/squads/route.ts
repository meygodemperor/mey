import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { notify } from "@/lib/notify";

/**
 * Squad mutations:
 *  { action: "join", squadId } / { action: "leave", squadId }
 *    (legacy bare { squadId } toggles too)
 *  { action: "create", name, purpose?, lookingFor?, wardId?, corps?, targetSize? }
 *    → creator auto-joined as captain.
 *  { action: "post", squadId, body } — member-only thread.
 *  { action: "captain-leave", squadId, strategy: "transfer"|"archive" }
 *    → captain exit needs confirm: transfer to earliest member or archive.
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Missing body." }, { status: 400 });
  const sb = await createServerSupabaseClient();
  const action = typeof body.action === "string" ? body.action : "join";
  const squadId = typeof body.squadId === "string" ? body.squadId : "";

  async function loadSquad() {
    if (!squadId) return null;
    const { data } = await sb
      .from("meyvanguard_squads")
      .select("id, name, leader_id, archived_at")
      .eq("id", squadId)
      .maybeSingle();
    return data;
  }

  if (action === "create") {
    const name = String(body.name ?? "").trim();
    const lookingFor = String(body.lookingFor ?? "").trim();
    const purpose = String(body.purpose ?? "").trim() || lookingFor;
    if (name.length < 3) return NextResponse.json({ error: "Name the Squad — three characters at least." }, { status: 400 });
    const targetSize = Math.min(99, Math.max(1, Number(body.targetSize ?? 6) || 6));
    const { data: created, error } = await sb
      .from("meyvanguard_squads")
      .insert({
        name: name.slice(0, 120),
        purpose: purpose.slice(0, 500),
        looking_for: (lookingFor || purpose).slice(0, 300),
        ward_id: typeof body.wardId === "string" && body.wardId ? body.wardId : hero.wardId,
        corps: String(body.corps ?? hero.corps ?? "").slice(0, 40),
        target_size: targetSize,
        leader_id: hero.heroId,
        creator_id: hero.heroId,
      })
      .select("id")
      .maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The Squad didn't stand up." }, { status: 400 });
    await sb.from("meyvanguard_squad_signups").insert({ squad_id: created.id, hero_id: hero.heroId });
    return NextResponse.json({ ok: true, id: created.id });
  }

  if (action === "post") {
    const postBody = String(body.body ?? "").trim();
    if (!postBody) return NextResponse.json({ error: "Say something worth recording." }, { status: 400 });
    const squad = await loadSquad();
    if (!squad) return NextResponse.json({ error: "Unknown squad." }, { status: 404 });
    const { data: signup } = await sb
      .from("meyvanguard_squad_signups")
      .select("id")
      .eq("squad_id", squad.id)
      .eq("hero_id", hero.heroId)
      .maybeSingle();
    const isMember = !!signup || squad.leader_id === hero.heroId;
    if (!isMember) return NextResponse.json({ error: "Squad threads are member-only — raise your hand first." }, { status: 403 });
    const { error } = await sb.from("meyvanguard_squad_posts").insert({
      squad_id: squad.id, hero_id: hero.heroId, body: postBody.slice(0, 1000),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const { data: members } = await sb.from("meyvanguard_squad_signups").select("hero_id").eq("squad_id", squad.id);
    const recipients = new Set<string>((members ?? []).map((m) => m.hero_id));
    if (squad.leader_id) recipients.add(squad.leader_id);
    recipients.delete(hero.heroId);
    for (const r of recipients) {
      await notify(r, "squad-post", `${hero.displayName} posted in ${squad.name}.`, `/call/${squad.id}`, hero.heroId);
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "captain-leave") {
    const squad = await loadSquad();
    if (!squad) return NextResponse.json({ error: "Unknown squad." }, { status: 404 });
    if (squad.leader_id !== hero.heroId) {
      return NextResponse.json({ error: "Only the captain can hand over the Squad." }, { status: 403 });
    }
    if (body.strategy === "archive") {
      const { error } = await sb.from("meyvanguard_squads").update({ archived_at: new Date().toISOString() }).eq("id", squad.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, archived: true });
    }
    if (body.strategy === "transfer") {
      const { data: nextCaptain } = await sb
        .from("meyvanguard_squad_signups")
        .select("hero_id")
        .eq("squad_id", squad.id)
        .neq("hero_id", hero.heroId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (!nextCaptain) {
        return NextResponse.json({ error: "No member to transfer to — archive the Squad instead." }, { status: 400 });
      }
      const { error } = await sb.from("meyvanguard_squads").update({ leader_id: nextCaptain.hero_id }).eq("id", squad.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      await sb.from("meyvanguard_squad_signups").delete().eq("squad_id", squad.id).eq("hero_id", hero.heroId);
      await notify(nextCaptain.hero_id, "squad-captain", `${hero.displayName} handed you captain of ${squad.name}.`, `/call/${squad.id}`, hero.heroId);
      return NextResponse.json({ ok: true, transferred: true });
    }
    return NextResponse.json({ error: "Pick transfer or archive to confirm." }, { status: 400 });
  }

  if (action === "join" || action === "leave" || body.action === undefined) {
    const squad = await loadSquad();
    if (!squad) return NextResponse.json({ error: "Unknown squad." }, { status: 404 });
    if (squad.archived_at) return NextResponse.json({ error: "That Squad has been archived." }, { status: 409 });
    const { data: existing } = await sb
      .from("meyvanguard_squad_signups")
      .select("id")
      .eq("squad_id", squad.id)
      .eq("hero_id", hero.heroId)
      .maybeSingle();
    const wantsLeave = action === "leave" || (!!existing && body.action === undefined);
    if (wantsLeave) {
      if (squad.leader_id === hero.heroId) {
        return NextResponse.json({
          error: "You're the captain — transfer leadership or archive the Squad to step down.",
          captain: true,
        }, { status: 409 });
      }
      if (!existing) return NextResponse.json({ ok: true, mine: false });
      const { error } = await sb.from("meyvanguard_squad_signups").delete().eq("id", existing.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      if (squad.leader_id && squad.leader_id !== hero.heroId) {
        await notify(squad.leader_id, "squad-leave", `${hero.displayName} stepped down from ${squad.name}.`, `/call/${squad.id}`, hero.heroId);
      }
      return NextResponse.json({ ok: true, mine: false });
    }
    if (existing) return NextResponse.json({ ok: true, mine: true });
    const { error } = await sb.from("meyvanguard_squad_signups").insert({ squad_id: squad.id, hero_id: hero.heroId });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (squad.leader_id && squad.leader_id !== hero.heroId) {
      await notify(squad.leader_id, "squad-join", `${hero.displayName} raised a hand for ${squad.name}.`, `/call/${squad.id}`, hero.heroId);
    }
    return NextResponse.json({ ok: true, mine: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
