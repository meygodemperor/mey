import { NextResponse, type NextRequest } from "next/server";
import { canTransition, type OpportunityStatus } from "@meymatrix/works";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { notify } from "@/lib/notify";

/**
 * Call / opportunities mutations (PLAN §4.2, §8) — two systems integrated:
 * helping needs no vote; an opportunity can spawn a Council matter, and a
 * passed matter can spawn execution opportunities.
 *
 *  { action: "create", kind, title, detail, urgency?, neededBy?, place?, agencyId? }
 *  { action: "respond", opportunityId }        → join as responder (first responder becomes owner-track)
 *  { action: "leave", opportunityId }          → stop helping
 *  { action: "set-status", opportunityId, status }   (works flow enforced)
 *  { action: "post-update", opportunityId, body }
 *  { action: "spawn-matter", opportunityId, title?, body? }  → linked Council issue
 *  { action: "spawn-execution", issueSlug, title, detail }   → opportunity under a matter
 */

const KINDS = ["help-request", "task", "concern"] as const;
const URGENCIES = ["normal", "soon", "now"] as const;

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "issue";
}

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const opportunityId = typeof body.opportunityId === "string" ? body.opportunityId : "";

  if (body.action === "create") {
    const title = String(body.title ?? "").trim();
    const detail = String(body.detail ?? "").trim();
    const kind = (KINDS as readonly string[]).includes(String(body.kind)) ? String(body.kind) : "concern";
    const urgency = (URGENCIES as readonly string[]).includes(String(body.urgency)) ? String(body.urgency) : "normal";
    if (title.length < 3) return NextResponse.json({ error: "Name the need — three characters at least." }, { status: 400 });
    if (detail.length < 3) return NextResponse.json({ error: "Say what's needed, in a sentence." }, { status: 400 });
    const place = typeof body.place === "string" ? body.place.split("·").map((p: string) => p.trim()) : [];
    const neededBy = typeof body.neededBy === "string" && body.neededBy ? new Date(body.neededBy) : null;
    const { data: created, error } = await sb.from("meyvanguard_opportunities").insert({
      kind,
      title: title.slice(0, 200),
      detail: detail.slice(0, 2000),
      urgency,
      needed_by: neededBy && !Number.isNaN(neededBy.getTime()) ? neededBy.toISOString() : null,
      suburb: (place[0] ?? hero.suburb ?? "").slice(0, 80),
      city: (place[1] ?? hero.city ?? "").slice(0, 80),
      province: (place[2] ?? hero.province ?? "").slice(0, 80),
      agency_id: typeof body.agencyId === "string" && body.agencyId ? body.agencyId : null,
      requester_hero_id: hero.heroId,
    }).select("id").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The opportunity didn't post." }, { status: 400 });
    return NextResponse.json({ ok: true, id: created.id });
  }

  if (body.action === "respond" || body.action === "leave") {
    if (!opportunityId) return NextResponse.json({ error: "Missing opportunity." }, { status: 400 });
    const { data: opp } = await sb.from("meyvanguard_opportunities").select("id, title, requester_hero_id, status").eq("id", opportunityId).maybeSingle();
    if (!opp) return NextResponse.json({ error: "Unknown opportunity." }, { status: 404 });
    if (body.action === "leave") {
      const { error } = await sb.from("meyvanguard_opportunity_responders").delete()
        .eq("opportunity_id", opportunityId).eq("hero_id", hero.heroId);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, mine: false });
    }
    if (opp.status === "done" || opp.status === "closed") {
      return NextResponse.json({ error: "That opportunity is finished — thank you for showing up anyway." }, { status: 409 });
    }
    const { data: existing } = await sb.from("meyvanguard_opportunity_responders")
      .select("hero_id").eq("opportunity_id", opportunityId).eq("hero_id", hero.heroId).maybeSingle();
    if (existing) return NextResponse.json({ ok: true, mine: true });
    const { count } = await sb.from("meyvanguard_opportunity_responders")
      .select("hero_id", { count: "exact", head: true }).eq("opportunity_id", opportunityId);
    const role = (count ?? 0) === 0 ? "owner" : "responder";
    const { error } = await sb.from("meyvanguard_opportunity_responders")
      .insert({ opportunity_id: opportunityId, hero_id: hero.heroId, role });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (opp.status === "open") {
      await sb.from("meyvanguard_opportunities").update({ status: "claimed", updated_at: new Date().toISOString() }).eq("id", opportunityId);
    }
    if (opp.requester_hero_id !== hero.heroId) {
      await notify(opp.requester_hero_id, "opportunity-response", `${hero.displayName} answered your Call: “${opp.title}”.`, `/call/${opportunityId}`, hero.heroId);
    }
    return NextResponse.json({ ok: true, mine: true, role });
  }

  if (body.action === "set-status") {
    if (!opportunityId) return NextResponse.json({ error: "Missing opportunity." }, { status: 400 });
    const target = String(body.status ?? "") as OpportunityStatus;
    const { data: opp } = await sb.from("meyvanguard_opportunities").select("id, title, status, requester_hero_id").eq("id", opportunityId).maybeSingle();
    if (!opp) return NextResponse.json({ error: "Unknown opportunity." }, { status: 404 });
    if (!canTransition(opp.status as OpportunityStatus, target)) {
      return NextResponse.json({ error: `Can't move ${opp.status} → ${target}.` }, { status: 400 });
    }
    const { error } = await sb.from("meyvanguard_opportunities")
      .update({ status: target, updated_at: new Date().toISOString() }).eq("id", opportunityId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "post-update") {
    const updateBody = String(body.body ?? "").trim();
    if (!opportunityId || !updateBody) return NextResponse.json({ error: "Say something worth recording." }, { status: 400 });
    const { error } = await sb.from("meyvanguard_opportunity_updates")
      .insert({ opportunity_id: opportunityId, hero_id: hero.heroId, body: updateBody.slice(0, 1000) });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "spawn-matter") {
    if (!opportunityId) return NextResponse.json({ error: "Missing opportunity." }, { status: 400 });
    const { data: opp } = await sb.from("meyvanguard_opportunities").select("*").eq("id", opportunityId).maybeSingle();
    if (!opp) return NextResponse.json({ error: "Unknown opportunity." }, { status: 404 });
    if (opp.source_issue_id) return NextResponse.json({ error: "This opportunity already carries a Council matter." }, { status: 409 });
    const title = String(body.title ?? opp.title).trim().slice(0, 200);
    const text = String(body.body ?? opp.detail).trim().slice(0, 2000);
    const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: created, error } = await sb.from("meyvanguard_issues").insert({
      slug,
      title,
      body: text,
      topic: "general",
      status: "open",
      realm: "community",
      authority_basis: "community-voice",
      matter_type: "advisory",
      scope_type: opp.agency_id ? "agency" : "national",
      scope_id: opp.agency_id,
      source_opportunity_id: opportunityId,
      quorum_participants: 3,
      quorum_weight: 50,
      closes_at: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(),
      proposer_hero_id: hero.heroId,
    }).select("id, slug").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The matter didn't land." }, { status: 400 });
    await sb.from("meyvanguard_opportunities")
      .update({ source_issue_id: created.id, updated_at: new Date().toISOString() }).eq("id", opportunityId);
    await notify(opp.requester_hero_id, "opportunity-escalated", `“${opp.title}” now needs a collective decision — a Council matter is open.`, `/council?issue=${created.slug}`, hero.heroId);
    return NextResponse.json({ ok: true, slug: created.slug });
  }

  if (body.action === "spawn-execution") {
    const issueSlug = String(body.issueSlug ?? "");
    const title = String(body.title ?? "").trim();
    const detail = String(body.detail ?? "").trim();
    if (!issueSlug || title.length < 3) return NextResponse.json({ error: "Name the execution job and the matter it serves." }, { status: 400 });
    const { data: issue } = await sb.from("meyvanguard_issues").select("id, title, status, owner_hero_id, proposer_hero_id").eq("slug", issueSlug).maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    if (issue.owner_hero_id !== hero.heroId && issue.proposer_hero_id !== hero.heroId && !hero.appAdmin) {
      return NextResponse.json({ error: "Only the mandate owner, proposer, or an app-admin can spawn execution opportunities." }, { status: 403 });
    }
    const { data: created, error } = await sb.from("meyvanguard_opportunities").insert({
      kind: "task",
      title: title.slice(0, 200),
      detail: (detail || `Carrying out the mandate from “${issue.title}”.`).slice(0, 2000),
      urgency: "normal",
      status: "open",
      suburb: hero.suburb, city: hero.city, province: hero.province,
      requester_hero_id: hero.heroId,
      source_issue_id: issue.id,
    }).select("id").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The opportunity didn't post." }, { status: 400 });
    return NextResponse.json({ ok: true, id: created.id });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
