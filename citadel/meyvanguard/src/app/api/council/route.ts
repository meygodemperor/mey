import { NextResponse, type NextRequest } from "next/server";
import { computeWeight, requiredQuorum, type Choice, type MatterType } from "@meymatrix/gov";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { notify } from "@/lib/notify";
import {
  evidenceFor, finalizeMatter, loadGovContext, type IssueRow,
} from "@/lib/gov-data";

/**
 * Council mutations (v2, PLAN §8) — the session identifies the hero.
 * Weights are computed by @meymatrix/gov (WEIGHT_POLICY_V1) and snapshotted
 * onto each vote; closing runs the engine resolver + hash-chained archive.
 * The legacy custodian veto endpoint is RETIRED — the Avatar seat is
 * symbolic and holds no in-app powers (decision log §2.2).
 *
 *  { action: "delegate", mode, delegateHeroId?, aiProxy?, topic?,
 *    scopeType?: "topic"|"issue"|"global"|"agency", scopeKey? }
 *  { action: "revoke", topic?, scopeType?, scopeKey? }
 *  { action: "vote", issueSlug, choice, declaredInterest? }
 *  { action: "propose", title, body, topic, topicTags?, realm?,
 *    matterType?, authorityBasis?, scopeType?, scopeId?, adultReserved?,
 *    disclosure?, closesInDays? }
 *  { action: "post", issueSlug, body }
 *  { action: "close", issueSlug, reason? }              → archive + mandate
 *  { action: "mandate-update", issueSlug, executionStatus?, executionNote?, ownerHeroId? }
 */

const MATTER_TYPES: MatterType[] = ["advisory", "binding-movement", "constitutional", "treasury"];
const BASES = ["movement-binding", "community-voice", "open-position"] as const;

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "issue";
}

async function learnFromVote(
  sb: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  heroId: string,
  topic: string,
  choice: Choice,
): Promise<void> {
  const { data: proxy } = await sb.from("meyvanguard_ai_proxies").select("slug, topic_positions, suggestions").eq("owner_hero_id", heroId).maybeSingle();
  if (!proxy) return;
  const positions = (proxy.topic_positions ?? {}) as Record<string, Choice>;
  if (positions[topic] && positions[topic] !== choice) {
    const suggestions = Array.isArray(proxy.suggestions) ? (proxy.suggestions as { topic: string; choice: Choice; basedOn: number }[]) : [];
    const existing = suggestions.find((s) => s.topic === topic && s.choice === choice);
    if (existing) existing.basedOn += 1;
    else suggestions.push({ topic, choice, basedOn: 1 });
    await sb.from("meyvanguard_ai_proxies").update({ suggestions: suggestions.slice(-12) }).eq("slug", proxy.slug);
  }
}

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const topicRaw = typeof body.topic === "string" && body.topic ? body.topic.slice(0, 40) : "general";
  const scopeType = ["topic", "issue", "global", "agency"].includes(String(body.scopeType)) ? String(body.scopeType) : "topic";
  const scopeKeyRaw = typeof body.scopeKey === "string" ? body.scopeKey.slice(0, 80) : "";
  const storageTopic =
    scopeType === "issue" ? `issue:${scopeKeyRaw || "general"}` :
    scopeType === "global" ? "global" :
    scopeType === "agency" ? `agency:${scopeKeyRaw}` : topicRaw;
  const storageScopeKey = scopeType === "topic" ? topicRaw : scopeKeyRaw;

  if (body.action === "delegate" || body.action === "revoke") {
    const mode = body.action === "revoke" ? "self" : body.mode;
    if (!["self", "hero", "ai"].includes(mode)) {
      return NextResponse.json({ error: "Unknown delegation mode." }, { status: 400 });
    }
    const { error: revokeError } = await sb
      .from("meyvanguard_delegations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("hero_id", hero.heroId)
      .eq("scope_type", scopeType)
      .eq("scope_key", storageScopeKey)
      .is("revoked_at", null);
    if (revokeError) return NextResponse.json({ error: revokeError.message }, { status: 400 });

    if (mode === "hero") {
      if (!body.delegateHeroId) return NextResponse.json({ error: "Pick a hero to follow." }, { status: 400 });
      if (String(body.delegateHeroId) === hero.heroId) {
        return NextResponse.json({ error: "You can't delegate to yourself — hold your own vote." }, { status: 400 });
      }
      const { error } = await sb.from("meyvanguard_delegations").insert({
        hero_id: hero.heroId, mode, delegate_hero_id: String(body.delegateHeroId), ai_proxy: null,
        topic: storageTopic, scope_type: scopeType, scope_key: storageScopeKey,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      await notify(String(body.delegateHeroId), "delegation", `${hero.displayName} lent their voice to you (${scopeType === "topic" ? topicRaw : scopeType}).`, "/council", hero.heroId);
    } else if (mode === "ai") {
      const { error } = await sb.from("meyvanguard_delegations").insert({
        hero_id: hero.heroId, mode, delegate_hero_id: null, ai_proxy: String(body.aiProxy ?? "steward"),
        topic: storageTopic, scope_type: scopeType, scope_key: storageScopeKey,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    } else if (body.action === "delegate") {
      const { error } = await sb.from("meyvanguard_delegations").insert({
        hero_id: hero.heroId, mode: "self", delegate_hero_id: null, ai_proxy: null,
        topic: storageTopic, scope_type: scopeType, scope_key: storageScopeKey,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  const issueSlug = typeof body.issueSlug === "string" ? body.issueSlug : "";

  if (body.action === "vote") {
    const { data: issue } = await sb
      .from("meyvanguard_issues")
      .select("*")
      .eq("slug", issueSlug)
      .maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    if (issue.status !== "open") return NextResponse.json({ error: "That issue is closed — its decision stands in the archive." }, { status: 409 });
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
    const declared = !!body.declaredInterest;
    const choice: Choice = declared ? "abstain" : body.choice;
    const ctx = await loadGovContext(sb);
    const heroLite = ctx.heroes.get(hero.heroId);
    const row = issue as unknown as IssueRow;
    const factors = heroLite
      ? computeWeight({
          realm: row.realm,
          scopeNational: row.scope_type === "national",
          adultReserved: row.adult_reserved,
          evidence: evidenceFor(ctx, row, heroLite),
        })
      : null;
    const { error } = await sb.from("meyvanguard_votes").upsert(
      {
        hero_id: hero.heroId, issue_id: issue.id, choice,
        cast_via: "direct", delegate_hero_id: null, proxy_id: null, rationale: "",
        weight: factors?.weight ?? null, factors: factors ?? null,
        declared_interest: declared,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "hero_id,issue_id" },
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (!declared) await learnFromVote(sb, hero.heroId, issue.topic, choice);
    const { data: delegators } = await sb
      .from("meyvanguard_delegations")
      .select("hero_id")
      .eq("delegate_hero_id", hero.heroId)
      .is("revoked_at", null);
    for (const d of delegators ?? []) {
      await notify(d.hero_id, "vote-cast", `${hero.displayName} voted “${choice}” on “${issue.title}” — your delegated voice followed.`, `/council?issue=${issue.slug}`, hero.heroId);
    }
    return NextResponse.json({ ok: true, weight: factors?.weight ?? null, factors });
  }

  if (body.action === "propose") {
    const title = String(body.title ?? "").trim();
    const text = String(body.body ?? "").trim();
    const issueTopic = String(body.topic ?? "general").trim().slice(0, 40) || "general";
    const topicTags = Array.isArray(body.topicTags)
      ? (body.topicTags as unknown[]).map((t) => String(t).trim().toLowerCase().slice(0, 40)).filter(Boolean).slice(0, 6)
      : [];
    const realm = body.realm === "party" ? "party" : "community";
    const matterType: MatterType = MATTER_TYPES.includes(body.matterType) ? body.matterType : "advisory";
    const authorityBasis = (BASES as readonly string[]).includes(String(body.authorityBasis))
      ? String(body.authorityBasis)
      : realm === "party" ? "movement-binding" : "community-voice";
    const scopeType = ["agency", "alliance", "national"].includes(String(body.scopeType)) ? String(body.scopeType) : "national";
    const scopeId = typeof body.scopeId === "string" && body.scopeId ? body.scopeId : null;
    const disclosure = String(body.disclosure ?? "").trim().slice(0, 500);
    if (title.length < 5) return NextResponse.json({ error: "Give the issue a title worth debating." }, { status: 400 });
    if (text.length < 10) return NextResponse.json({ error: "State the issue plainly — a sentence at least." }, { status: 400 });
    if (matterType === "treasury" && disclosure.length < 10) {
      return NextResponse.json({ error: "Treasury matters need a disclosure: source, amount, purpose." }, { status: 400 });
    }
    if ((scopeType === "agency" || scopeType === "alliance") && !scopeId) {
      return NextResponse.json({ error: "Pick the Agency or Alliance this matter belongs to." }, { status: 400 });
    }
    // Light-touch anti-spam: at most 10 proposals per hero per hour.
    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await sb.from("meyvanguard_issues")
      .select("id", { count: "exact", head: true })
      .eq("proposer_hero_id", hero.heroId).gte("created_at", hourAgo);
    if ((count ?? 0) >= 10) return NextResponse.json({ error: "You've proposed a lot this hour — let the Council breathe, then try again." }, { status: 429 });

    const days = Math.min(90, Math.max(1, Number(body.closesInDays) || 14));
    const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
    const quorum = requiredQuorum(matterType, 50);
    const { data: created, error } = await sb
      .from("meyvanguard_issues")
      .insert({
        slug,
        title: title.slice(0, 200),
        body: text.slice(0, 2000),
        topic: issueTopic,
        topic_tags: topicTags,
        status: "open",
        realm,
        constitutional: matterType === "constitutional",
        matter_type: matterType,
        authority_basis: authorityBasis,
        scope_type: scopeType,
        scope_id: scopeId,
        adult_reserved: !!body.adultReserved,
        disclosure,
        source_opportunity_id: typeof body.sourceOpportunityId === "string" && body.sourceOpportunityId ? body.sourceOpportunityId : null,
        quorum_participants: quorum.participants,
        quorum_weight: realm === "party" ? quorum.participants : 50,
        closes_at: new Date(Date.now() + days * 24 * 3600 * 1000).toISOString(),
        proposer_hero_id: hero.heroId,
      })
      .select("id, slug")
      .maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The issue didn't land." }, { status: 400 });
    if (typeof body.sourceOpportunityId === "string" && body.sourceOpportunityId) {
      await sb.from("meyvanguard_opportunities")
        .update({ source_issue_id: created.id, updated_at: new Date().toISOString() })
        .eq("id", body.sourceOpportunityId);
    }
    const { data: admins } = await sb.from("meyvanguard_heroes").select("id").eq("app_admin", true);
    for (const a of admins ?? []) {
      if (a.id !== hero.heroId) await notify(a.id, "issue-proposed", `${hero.displayName} proposed “${title}”.`, `/council?issue=${created.slug}`, hero.heroId);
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

  if (body.action === "close") {
    const { data: issue } = await sb
      .from("meyvanguard_issues")
      .select("*")
      .eq("slug", issueSlug)
      .maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    if (issue.status === "closed") return NextResponse.json({ error: "That issue is already decided." }, { status: 409 });
    if (issue.proposer_hero_id !== hero.heroId && !hero.appAdmin) {
      return NextResponse.json({ error: "Only the proposer or an app-admin can close an issue." }, { status: 403 });
    }
    const { data: decision } = await sb.from("meyvanguard_decisions").select("id").eq("issue_id", issue.id).maybeSingle();
    if (decision) return NextResponse.json({ error: "A decision already stands for this issue." }, { status: 409 });
    const reason = String(body.reason ?? "Closed into the archive.").slice(0, 500);
    let outcome: string;
    try {
      const ctx = await loadGovContext(sb);
      ({ outcome } = await finalizeMatter(sb, ctx, issue as unknown as IssueRow, reason));
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Finalize failed." }, { status: 400 });
    }
    const { data: voters } = await sb.from("meyvanguard_votes").select("hero_id").eq("issue_id", issue.id);
    const seen = new Set<string>();
    for (const v of voters ?? []) {
      if (v.hero_id === hero.heroId || seen.has(v.hero_id)) continue;
      seen.add(v.hero_id);
      await notify(v.hero_id, "decision", `“${issue.title}” — ${outcome}. The archive records it.`, `/council/archive`, hero.heroId);
    }
    return NextResponse.json({ ok: true, outcome });
  }

  if (body.action === "mandate-update") {
    const { data: issue } = await sb.from("meyvanguard_issues").select("*").eq("slug", issueSlug).maybeSingle();
    if (!issue) return NextResponse.json({ error: "Unknown issue." }, { status: 404 });
    const isOwner = issue.owner_hero_id === hero.heroId;
    const isProposer = issue.proposer_hero_id === hero.heroId;
    if (!isOwner && !isProposer && !hero.appAdmin) {
      return NextResponse.json({ error: "Only the mandate owner, the proposer, or an app-admin can update execution." }, { status: 403 });
    }
    const patch: Record<string, unknown> = { mandate_updated_at: new Date().toISOString() };
    if (body.executionStatus !== undefined) {
      if (!["mandated", "in_progress", "done", "failed_openly"].includes(String(body.executionStatus))) {
        return NextResponse.json({ error: "Unknown execution status." }, { status: 400 });
      }
      patch.execution_status = String(body.executionStatus);
    }
    if (typeof body.executionNote === "string") patch.execution_note = body.executionNote.slice(0, 1000);
    if (typeof body.ownerHeroId === "string" && body.ownerHeroId) patch.owner_hero_id = body.ownerHeroId;
    const { error } = await sb.from("meyvanguard_issues").update(patch).eq("id", issue.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (patch.owner_hero_id && patch.owner_hero_id !== hero.heroId) {
      await notify(String(patch.owner_hero_id), "mandate", `You now own execution of “${issue.title}”.`, `/council?issue=${issue.slug}`, hero.heroId);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
