import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { notify } from "@/lib/notify";

/**
 * Council mutations — the session identifies the hero; every write
 * lands in Supabase. Tallies are the SQL projection
 * (meyvanguard_issue_tally: direct + transitively delegated weight,
 * Community weighted / Party equal).
 *
 *  { action: "delegate", mode, delegateHeroId?, aiProxy?, topic? }
 *  { action: "revoke", topic? }
 *  { action: "vote", issueSlug, choice: "for"|"against"|"abstain"|null }
 *  { action: "propose", title, body, topic, realm?, constitutional? }
 *  { action: "post", issueSlug, body }              → debate thread
 *  { action: "close", issueSlug, reason? }          → decision ledger
 *  { action: "veto", issueSlug, reason? }           → custodian, Party only
 */

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "issue";
}

async function tallyAndDecide(
  sb: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  issue: { id: string; quorum_participants: number; quorum_weight: number; constitutional: boolean },
  outcomeOverride: string | null,
  vetoedBy: string | null,
  reason: string,
): Promise<{ outcome: string; tally: Record<string, number> }> {
  const { data } = await sb.rpc("meyvanguard_issue_tally", { p_issue_id: issue.id });
  const t = ((data?.[0] ?? {}) as Record<string, number>);
  const forW = Number(t.for_w ?? 0);
  const againstW = Number(t.against_w ?? 0);
  const abstainW = Number(t.abstain_w ?? 0);
  const participants = Number(t.participants ?? 0);
  const turnout = Number(t.turnout_w ?? 0);
  const quorumMet = participants >= issue.quorum_participants && turnout >= issue.quorum_weight;
  let outcome = outcomeOverride;
  if (!outcome) {
    if (!quorumMet) outcome = "no-quorum";
    else {
      const casts = forW + againstW;
      const passes = issue.constitutional ? casts > 0 && forW * 3 >= casts * 2 : forW > againstW;
      outcome = passes ? "passed" : "failed";
    }
  }
  await sb.from("meyvanguard_decisions").insert({
    issue_id: issue.id,
    outcome,
    for_weight: forW,
    against_weight: againstW,
    abstain_weight: abstainW,
    participants,
    turnout_weight: turnout,
    quorum_met: quorumMet,
    vetoed_by: vetoedBy,
    reason: reason.slice(0, 500),
  });
  return { outcome, tally: t };
}

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const topic = typeof body.topic === "string" && body.topic ? body.topic.slice(0, 40) : "general";

  if (body.action === "delegate" || body.action === "revoke") {
    const mode = body.action === "revoke" ? "self" : body.mode;
    if (!["self", "hero", "ai"].includes(mode)) {
      return NextResponse.json({ error: "Unknown delegation mode." }, { status: 400 });
    }
    const { error: revokeError } = await sb
      .from("meyvanguard_delegations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("hero_id", hero.heroId)
      .eq("topic", topic)
      .is("revoked_at", null);
    if (revokeError) return NextResponse.json({ error: revokeError.message }, { status: 400 });

    if (mode === "hero") {
      if (!body.delegateHeroId) return NextResponse.json({ error: "Pick a hero to follow." }, { status: 400 });
      if (String(body.delegateHeroId) === hero.heroId) {
        return NextResponse.json({ error: "You can't delegate to yourself — hold your own vote." }, { status: 400 });
      }
      const { error } = await sb.from("meyvanguard_delegations").insert({
        hero_id: hero.heroId, mode, delegate_hero_id: String(body.delegateHeroId), ai_proxy: null, topic,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      await notify(String(body.delegateHeroId), "delegation", `${hero.displayName} lent their voice to you on ${topic}.`, "/council", hero.heroId);
    } else if (mode === "ai") {
      const { error } = await sb.from("meyvanguard_delegations").insert({
        hero_id: hero.heroId, mode, delegate_hero_id: null, ai_proxy: String(body.aiProxy ?? "steward"), topic,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    } else if (body.action === "delegate") {
      const { error } = await sb.from("meyvanguard_delegations").insert({
        hero_id: hero.heroId, mode: "self", delegate_hero_id: null, ai_proxy: null, topic,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  const issueSlug = typeof body.issueSlug === "string" ? body.issueSlug : "";

  if (body.action === "vote") {
    const { data: issue } = await sb
      .from("meyvanguard_issues")
      .select("id, slug, title, topic, status, closes_at")
      .eq("slug", issueSlug)
      .maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    if (issue.status !== "open") return NextResponse.json({ error: "That issue is closed — its decision stands in the ledger." }, { status: 409 });
    if (issue.closes_at && new Date(issue.closes_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "That issue has closed for voting." }, { status: 409 });
    }
    if (body.choice === null) {
      const { error } = await sb.from("meyvanguard_votes").delete()
        .eq("hero_id", hero.heroId).eq("issue_id", issue.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }
    if (!["for", "against", "abstain"].includes(body.choice)) {
      return NextResponse.json({ error: "Choice must be for, against or abstain." }, { status: 400 });
    }
    const { error } = await sb.from("meyvanguard_votes").upsert(
      { hero_id: hero.heroId, issue_id: issue.id, choice: body.choice, updated_at: new Date().toISOString() },
      { onConflict: "hero_id,issue_id" },
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    // Delegators whose weight followed this vote get told.
    const { data: delegators } = await sb
      .from("meyvanguard_delegations")
      .select("hero_id")
      .eq("delegate_hero_id", hero.heroId)
      .is("revoked_at", null)
      .in("topic", [issue.topic, "general"]);
    for (const d of delegators ?? []) {
      await notify(d.hero_id, "vote-cast", `${hero.displayName} voted “${body.choice}” on “${issue.title}” — your delegated voice followed.`, `/council?issue=${issue.slug}`, hero.heroId);
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "propose") {
    const title = String(body.title ?? "").trim();
    const text = String(body.body ?? "").trim();
    const issueTopic = String(body.topic ?? "general").trim().slice(0, 40) || "general";
    const realm = body.realm === "party" ? "party" : "community";
    if (title.length < 5) return NextResponse.json({ error: "Give the issue a title worth debating." }, { status: 400 });
    if (text.length < 10) return NextResponse.json({ error: "State the issue plainly — a sentence at least." }, { status: 400 });
    const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: created, error } = await sb
      .from("meyvanguard_issues")
      .insert({
        slug,
        title: title.slice(0, 200),
        body: text.slice(0, 2000),
        topic: issueTopic,
        status: "open",
        realm,
        constitutional: !!body.constitutional,
        quorum_participants: 3,
        quorum_weight: realm === "party" ? 3 : 50,
        closes_at: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(),
        proposer_hero_id: hero.heroId,
      })
      .select("id, slug")
      .maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The issue didn't land." }, { status: 400 });
    const { data: custodians } = await sb.from("meyvanguard_heroes").select("id").eq("is_custodian", true);
    for (const c of custodians ?? []) {
      if (c.id !== hero.heroId) await notify(c.id, "issue-proposed", `${hero.displayName} proposed “${title}”.`, `/council?issue=${created.slug}`, hero.heroId);
    }
    return NextResponse.json({ ok: true, slug: created.slug });
  }

  if (body.action === "post") {
    const postBody = String(body.body ?? "").trim();
    if (!postBody) return NextResponse.json({ error: "Say something worth recording." }, { status: 400 });
    const { data: issue } = await sb
      .from("meyvanguard_issues")
      .select("id, title, proposer_hero_id")
      .eq("slug", issueSlug)
      .maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    const { error } = await sb.from("meyvanguard_issue_posts").insert({
      issue_id: issue.id, hero_id: hero.heroId, body: postBody.slice(0, 1000),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (issue.proposer_hero_id && issue.proposer_hero_id !== hero.heroId) {
      await notify(issue.proposer_hero_id, "debate", `${hero.displayName} joined the debate on “${issue.title}”.`, `/council?issue=${issueSlug}`, hero.heroId);
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "close" || body.action === "veto") {
    const { data: issue } = await sb
      .from("meyvanguard_issues")
      .select("id, slug, title, status, realm, quorum_participants, quorum_weight, constitutional, proposer_hero_id")
      .eq("slug", issueSlug)
      .maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    if (issue.status === "closed") return NextResponse.json({ error: "That issue is already decided." }, { status: 409 });
    const isVeto = body.action === "veto";
    if (isVeto) {
      if (!hero.isCustodian) {
        return NextResponse.json({ error: "The Avatar Vision Veto belongs to the custodian seat." }, { status: 403 });
      }
      if (issue.realm !== "party") {
        return NextResponse.json({ error: "The Vision Veto guards Party Watch issues only (Clause 32)." }, { status: 400 });
      }
    } else if (issue.proposer_hero_id !== hero.heroId && !hero.isCustodian) {
      return NextResponse.json({ error: "Only the proposer or the custodian can close an issue." }, { status: 403 });
    }
    const { data: decision } = await sb.from("meyvanguard_decisions").select("id").eq("issue_id", issue.id).maybeSingle();
    if (decision) return NextResponse.json({ error: "A decision already stands for this issue." }, { status: 409 });
    const reason = isVeto
      ? String(body.reason ?? "Avatar Vision Veto — the founding values are guarded.").slice(0, 500)
      : String(body.reason ?? "Closed into the open ledger.").slice(0, 500);
    const { outcome } = await tallyAndDecide(sb, issue, isVeto ? "vetoed" : null, isVeto ? hero.heroId : null, reason);
    const { error: updateError } = await sb
      .from("meyvanguard_issues")
      .update({ status: "closed" })
      .eq("id", issue.id);
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });
    const { data: voters } = await sb.from("meyvanguard_votes").select("hero_id").eq("issue_id", issue.id);
    const seen = new Set<string>();
    for (const v of voters ?? []) {
      if (v.hero_id === hero.heroId || seen.has(v.hero_id)) continue;
      seen.add(v.hero_id);
      await notify(v.hero_id, isVeto ? "decision-veto" : "decision", `“${issue.title}” — ${outcome}. The ledger records it.`, `/council?issue=${issue.slug}`, hero.heroId);
    }
    return NextResponse.json({ ok: true, outcome });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
