import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import {
  buildArchivalSnapshot,
  computeWeight,
  decideProxyVote,
  evaluateTally,
  requiredQuorum,
  resolveVotes,
  type AuthorityBasis,
  type Choice,
  type MatterType,
  type Realm,
  type ResolvedVote,
  type TallyResult,
  type VoterEvidence,
  type WeightFactors,
} from "@meymatrix/gov";
import type { MyWeightView } from "./board-types";

/**
 * Server-side gov context: loads every row the @meymatrix/gov engine needs
 * (heroes, votes, delegations, acts, opportunities, proxies) once, then
 * computes weights/tallies deterministically in TypeScript. The legacy SQL
 * tally RPC is no longer consulted — the engine is the single law.
 */

export type Sb = Awaited<ReturnType<typeof createServerSupabaseClient>>;

export interface IssueRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  topic: string;
  topic_tags: string[];
  status: string;
  realm: Realm;
  constitutional: boolean;
  matter_type: MatterType;
  authority_basis: AuthorityBasis;
  scope_type: "agency" | "alliance" | "national";
  scope_id: string | null;
  adult_reserved: boolean;
  source_opportunity_id: string | null;
  owner_hero_id: string | null;
  execution_status: string | null;
  execution_note: string;
  mandate_opened_at: string | null;
  mandate_updated_at: string | null;
  quorum_participants: number;
  quorum_weight: number;
  closes_at: string | null;
  proposer_hero_id: string | null;
  disclosure: string;
}

export interface HeroLite {
  id: string;
  name: string;
  handle: string;
  wardId: string | null;
  ageYears: number;
  isFounderOf: string[];
}

interface DelegationRow {
  hero_id: string;
  mode: string;
  delegate_hero_id: string | null;
  ai_proxy: string | null;
  topic: string;
  scope_type: string;
  scope_key: string;
  expires_at: string | null;
}

interface ProxyRow {
  slug: string;
  owner_hero_id: string | null;
  enabled: boolean;
  topic_positions: Record<string, Choice>;
}

export interface GovContext {
  heroes: Map<string, HeroLite>;
  agencies: Map<string, { id: string; name: string; wardId: string | null; founderId: string | null }>;
  allianceAgencies: Map<string, string[]>;
  allianceNames: Map<string, string>;
  actsByHeroTag: Map<string, Map<string, number>>;
  requesterByOpportunity: Map<string, string>;
  respondersByOpportunity: Map<string, Set<string>>;
  opportunitiesByIssue: Map<string, string[]>;
  votesByIssue: Map<string, { heroId: string; choice: Choice; castVia: string | null; proxyId: string | null; rationale: string }[]>;
  delegations: DelegationRow[];
  publicProxyChoices: Map<string, Map<string, Choice>>;
  personalProxies: ProxyRow[];
}

function ageOf(row: Record<string, unknown>): number {
  const by = row.birth_year as number | null;
  if (by) return Math.max(0, new Date().getFullYear() - by);
  const ay = row.age_years as number | null;
  return ay && ay > 0 ? ay : 18;
}

export async function loadGovContext(sb: Sb): Promise<GovContext> {
  const [heroesRes, agenciesRes, allianceMembersRes, alliancesRes, actsRes, votesRes, delegationsRes, proxiesRes, positionsRes, opportunitiesRes, respondersRes] =
    await Promise.all([
      sb.from("meyvanguard_heroes").select("id, name, handle, ward_id, birth_year, age_years"),
      sb.from("meyvanguard_agencies").select("id, name, ward_id, founder_hero_id"),
      sb.from("meyvanguard_alliance_members").select("alliance_id, agency_id").eq("status", "member"),
      sb.from("meyvanguard_alliances").select("id, name"),
      sb.from("meyvanguard_actions").select("hero_id, tags").eq("status", "verified"),
      sb.from("meyvanguard_votes").select("hero_id, issue_id, choice, cast_via, proxy_id, rationale"),
      sb.from("meyvanguard_delegations").select("hero_id, mode, delegate_hero_id, ai_proxy, topic, scope_type, scope_key, expires_at").is("revoked_at", null),
      sb.from("meyvanguard_ai_proxies").select("slug, owner_hero_id, enabled, topic_positions"),
      sb.from("meyvanguard_proxy_positions").select("proxy_slug, issue_id, choice"),
      sb.from("meyvanguard_opportunities").select("id, requester_hero_id, source_issue_id"),
      sb.from("meyvanguard_opportunity_responders").select("opportunity_id, hero_id"),
    ]);

  const agencies = new Map<string, GovContext["agencies"] extends Map<string, infer V> ? V : never>();
  const foundersByHero = new Map<string, string[]>();
  for (const a of agenciesRes.data ?? []) {
    agencies.set(a.id, { id: a.id, name: a.name, wardId: a.ward_id, founderId: a.founder_hero_id });
    if (a.founder_hero_id) {
      const list = foundersByHero.get(a.founder_hero_id) ?? [];
      list.push(a.id);
      foundersByHero.set(a.founder_hero_id, list);
    }
  }
  const heroes = new Map<string, HeroLite>();
  for (const h of heroesRes.data ?? []) {
    heroes.set(h.id, {
      id: h.id,
      name: h.name,
      handle: h.handle,
      wardId: h.ward_id,
      ageYears: ageOf(h as unknown as Record<string, unknown>),
      isFounderOf: foundersByHero.get(h.id) ?? [],
    });
  }
  const allianceAgencies = new Map<string, string[]>();
  for (const m of allianceMembersRes.data ?? []) {
    const list = allianceAgencies.get(m.alliance_id) ?? [];
    list.push(m.agency_id);
    allianceAgencies.set(m.alliance_id, list);
  }
  const allianceNames = new Map<string, string>((alliancesRes.data ?? []).map((a) => [a.id, a.name]));
  const actsByHeroTag = new Map<string, Map<string, number>>();
  for (const a of actsRes.data ?? []) {
    const byTag = actsByHeroTag.get(a.hero_id) ?? new Map<string, number>();
    for (const t of (a.tags ?? []) as string[]) byTag.set(t, (byTag.get(t) ?? 0) + 1);
    byTag.set("__all__", (byTag.get("__all__") ?? 0) + 1);
    actsByHeroTag.set(a.hero_id, byTag);
  }
  const votesByIssue = new Map<string, { heroId: string; choice: Choice; castVia: string | null; proxyId: string | null; rationale: string }[]>();
  for (const v of votesRes.data ?? []) {
    const list = votesByIssue.get(v.issue_id) ?? [];
    list.push({ heroId: v.hero_id, choice: v.choice as Choice, castVia: v.cast_via, proxyId: v.proxy_id, rationale: v.rationale ?? "" });
    votesByIssue.set(v.issue_id, list);
  }
  const requesterByOpportunity = new Map<string, string>();
  const respondersByOpportunity = new Map<string, Set<string>>();
  const opportunitiesByIssue = new Map<string, string[]>();
  for (const o of opportunitiesRes.data ?? []) {
    requesterByOpportunity.set(o.id, o.requester_hero_id);
    if (o.source_issue_id) {
      const list = opportunitiesByIssue.get(o.source_issue_id) ?? [];
      list.push(o.id);
      opportunitiesByIssue.set(o.source_issue_id, list);
    }
  }
  for (const r of respondersRes.data ?? []) {
    const set = respondersByOpportunity.get(r.opportunity_id) ?? new Set<string>();
    set.add(r.hero_id);
    respondersByOpportunity.set(r.opportunity_id, set);
  }
  const publicProxyChoices = new Map<string, Map<string, Choice>>();
  for (const p of positionsRes.data ?? []) {
    const byIssue = publicProxyChoices.get(p.proxy_slug) ?? new Map<string, Choice>();
    byIssue.set(p.issue_id, p.choice as Choice);
    publicProxyChoices.set(p.proxy_slug, byIssue);
  }
  const personalProxies = ((proxiesRes.data ?? []) as ProxyRow[]).filter((p) => p.owner_hero_id);
  return {
    heroes,
    agencies: agencies as GovContext["agencies"],
    allianceAgencies,
    allianceNames,
    actsByHeroTag,
    requesterByOpportunity,
    respondersByOpportunity,
    opportunitiesByIssue,
    votesByIssue: votesByIssue as GovContext["votesByIssue"],
    delegations: (delegationsRes.data ?? []) as DelegationRow[],
    publicProxyChoices,
    personalProxies,
  };
}

export function scopeLabelOf(ctx: GovContext, issue: IssueRow): string {
  if (issue.scope_type === "agency" && issue.scope_id) return ctx.agencies.get(issue.scope_id)?.name ?? "An Agency";
  if (issue.scope_type === "alliance" && issue.scope_id) return ctx.allianceNames.get(issue.scope_id) ?? "An Alliance";
  return issue.realm === "party" ? "MeyVanguard (Party Realm)" : "South Africa (national)";
}

function isAgencyMember(ctx: GovContext, issue: IssueRow, hero: HeroLite): boolean {
  const agencyIds: string[] =
    issue.scope_type === "agency" && issue.scope_id
      ? [issue.scope_id]
      : issue.scope_type === "alliance" && issue.scope_id
        ? (ctx.allianceAgencies.get(issue.scope_id) ?? [])
        : [];
  return agencyIds.some((aid) => {
    const ag = ctx.agencies.get(aid);
    return !!ag && (ag.founderId === hero.id || (!!ag.wardId && ag.wardId === hero.wardId));
  });
}

function linkedOpportunityIds(ctx: GovContext, issue: IssueRow): string[] {
  const ids: string[] = [];
  if (issue.source_opportunity_id) ids.push(issue.source_opportunity_id);
  ids.push(...(ctx.opportunitiesByIssue.get(issue.id) ?? []));
  return Array.from(new Set(ids));
}

export function evidenceFor(
  ctx: GovContext,
  issue: IssueRow,
  hero: HeroLite,
): VoterEvidence {
  const tags = Array.from(new Set([issue.topic, ...(issue.topic_tags ?? [])]));
  const byTag = ctx.actsByHeroTag.get(hero.id);
  let domainActCount = 0;
  if (byTag) for (const t of tags) domainActCount += byTag.get(t) ?? 0;
  const linked = linkedOpportunityIds(ctx, issue);
  const isLinkedRequester = linked.some((id) => ctx.requesterByOpportunity.get(id) === hero.id);
  const isLinkedResponder = linked.some((id) => ctx.respondersByOpportunity.get(id)?.has(hero.id));
  return {
    heroId: hero.id,
    ageYears: hero.ageYears,
    isAgencyMember: isAgencyMember(ctx, issue, hero),
    isLinkedRequester,
    isLinkedResponder,
    domainActCount,
  };
}

function stakeReason(ev: VoterEvidence): string {
  if (ev.isLinkedRequester) return "You raised the linked need — your stake counts most.";
  if (ev.isLinkedResponder) return "You answered the linked Call — participation earns stake.";
  if (ev.isAgencyMember) return "Member of the Agency this matter belongs to.";
  return "No special stake on this matter — the standard voice.";
}

export interface MatterTallyView {
  tally: TallyResult;
  resolved: ResolvedVote[];
  delegatedWeight: number;
  directCount: number;
  factorsByHero: Map<string, WeightFactors>;
  stakeReasons: Map<string, string>;
  competenceActs: Map<string, number>;
  rollCount: number;
  requiredParticipants: number;
}

function delegationCovers(d: DelegationRow, issue: IssueRow): boolean {
  if (d.expires_at && new Date(d.expires_at).getTime() <= Date.now()) return false;
  if (d.scope_type === "issue") return d.scope_key === issue.slug;
  if (d.scope_type === "agency") return issue.scope_type === "agency" && d.scope_key === issue.scope_id;
  if (d.scope_type === "global") return true;
  // topic scope (legacy + v2 topic rows share the topic column)
  const tags = [issue.topic, ...(issue.topic_tags ?? [])];
  return d.topic === "general" || tags.includes(d.topic);
}

export function computeMatterTally(
  ctx: GovContext,
  issue: IssueRow,
): MatterTallyView {
  const scopeNational = issue.scope_type === "national";
  const weights: Record<string, number> = {};
  const factorsByHero = new Map<string, WeightFactors>();
  const stakeReasons = new Map<string, string>();
  const competenceActs = new Map<string, number>();
  for (const hero of ctx.heroes.values()) {
    const ev = evidenceFor(ctx, issue, hero);
    const f = computeWeight({ realm: issue.realm, scopeNational, adultReserved: issue.adult_reserved, evidence: ev });
    weights[hero.id] = f.weight;
    factorsByHero.set(hero.id, f);
    stakeReasons.set(hero.id, stakeReason(ev));
    competenceActs.set(hero.id, ev.domainActCount);
  }
  const directVotes: Record<string, Choice> = {};
  for (const v of ctx.votesByIssue.get(issue.id) ?? []) directVotes[v.heroId] = v.choice;

  const edges: { from: string; to: string }[] = [];
  const proxyChoices = new Map<string, Choice>();
  for (const d of ctx.delegations) {
    if (Object.hasOwn(directVotes, d.hero_id)) continue;
    if (!delegationCovers(d, issue)) continue;
    if (d.mode === "hero" && d.delegate_hero_id) {
      edges.push({ from: d.hero_id, to: d.delegate_hero_id });
    } else if (d.mode === "ai" && d.ai_proxy) {
      const pseudo = `proxy:${d.ai_proxy}`;
      const choice = ctx.publicProxyChoices.get(d.ai_proxy)?.get(issue.id);
      if (choice) {
        directVotes[pseudo] = choice;
        proxyChoices.set(pseudo, choice);
        if (!(pseudo in weights)) weights[pseudo] = 0;
        edges.push({ from: d.hero_id, to: pseudo });
      }
    }
  }
  const { resolved, unusedWeight } = resolveVotes({ weights, directVotes, edges });
  void unusedWeight;
  const rollCount = scopeRollCount(ctx, issue);
  const tally = evaluateTally({ matterType: issue.matter_type, rollCount, resolved });
  const delegatedWeight = resolved.filter((r) => r.via === "delegate").reduce((s, r) => s + r.effectiveWeight, 0);
  const directCount = resolved.filter((r) => r.via === "self").length;
  return {
    tally,
    resolved,
    delegatedWeight,
    directCount,
    factorsByHero,
    stakeReasons,
    competenceActs,
    rollCount,
    requiredParticipants: requiredQuorum(issue.matter_type, rollCount).participants,
  };
}

export function scopeRollCount(ctx: GovContext, issue: IssueRow): number {
  if (issue.scope_type === "national" || issue.realm === "party") return Math.max(1, ctx.heroes.size);
  const member = new Set<string>();
  for (const hero of ctx.heroes.values()) {
    if (isAgencyMember(ctx, issue, hero)) member.add(hero.id);
  }
  return Math.max(1, member.size);
}

export function myWeightView(view: MatterTallyView, heroId: string | null): MyWeightView | null {
  if (!heroId) return null;
  const f = view.factorsByHero.get(heroId);
  if (!f) return null;
  return {
    weight: f.weight,
    base: f.base,
    stakeMultiplier: f.stakeMultiplier,
    competenceMultiplier: f.competenceMultiplier,
    compressed: f.compressed,
    partyEqual: f.partyEqual,
    stakeReason: view.stakeReasons.get(heroId) ?? "",
    competenceActs: view.competenceActs.get(heroId) ?? 0,
  };
}

/** Evaluate personal proxies for one issue; insert proxy votes where they cast. Returns count inserted. */
export async function ensurePersonalProxyVotes(sb: Sb, ctx: GovContext, issue: IssueRow): Promise<number> {
  const existing = new Set((ctx.votesByIssue.get(issue.id) ?? []).map((v) => v.heroId));
  const topics = [issue.topic, ...(issue.topic_tags ?? [])];
  let inserted = 0;
  for (const proxy of ctx.personalProxies) {
    const owner = proxy.owner_hero_id;
    if (!owner || !proxy.enabled || existing.has(owner)) continue;
    const delegated = ctx.delegations.some((d) => d.hero_id === owner && delegationCovers(d, issue));
    if (delegated) continue;
    const decision = decideProxyVote({ positions: proxy.topic_positions ?? {}, matterTopics: topics });
    if (!decision.choice) continue;
    const hero = ctx.heroes.get(owner);
    const factors = hero
      ? computeWeight({ realm: issue.realm, scopeNational: issue.scope_type === "national", adultReserved: issue.adult_reserved, evidence: evidenceFor(ctx, issue, hero) })
      : null;
    const { error } = await sb.from("meyvanguard_votes").upsert(
      {
        hero_id: owner,
        issue_id: issue.id,
        choice: decision.choice,
        cast_via: "proxy",
        proxy_id: proxy.slug,
        rationale: decision.rationale,
        weight: factors?.weight ?? null,
        factors: factors ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "hero_id,issue_id" },
    );
    if (!error) inserted += 1;
  }
  return inserted;
}

export function scopeChainKeyOf(issue: IssueRow): string {
  return `${issue.scope_type}:${issue.scope_id ?? "global"}`;
}

/** Finalize a matter: proxy votes → gov tally → hash-chained decision → mandate fields. */
export async function finalizeMatter(
  sb: Sb,
  ctx: GovContext,
  issue: IssueRow,
  reason: string,
): Promise<{ outcome: string; tally: TallyResult }> {
  await ensurePersonalProxyVotes(sb, ctx, issue);
  const fresh = await loadGovContext(sb);
  const view = computeMatterTally(fresh, issue);
  const { tally } = view;
  const chainKey = scopeChainKeyOf(issue);
  const { data: prev } = await sb
    .from("meyvanguard_decisions")
    .select("snapshot_hash")
    .eq("scope_chain_key", chainKey)
    .order("decided_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const snapshot = await buildArchivalSnapshot(
    {
      matterId: issue.id,
      title: issue.title,
      matterType: issue.matter_type,
      authorityBasis: issue.authority_basis,
      realm: issue.realm,
      scopeLabel: scopeLabelOf(fresh, issue),
      closedAtISO: new Date().toISOString(),
      policy: "WEIGHT_POLICY_V1",
      votes: view.resolved,
      resolved: {
        forWeight: tally.forWeight,
        againstWeight: tally.againstWeight,
        abstainWeight: tally.abstainWeight,
        participants: tally.participants,
        turnoutWeight: tally.turnoutWeight,
      },
      quorumMet: tally.quorumMet,
      outcome: tally.outcome,
    },
    (prev?.snapshot_hash as string | null) ?? null,
  );
  const { error } = await sb.from("meyvanguard_decisions").insert({
    issue_id: issue.id,
    outcome: tally.outcome,
    for_weight: tally.forWeight,
    against_weight: tally.againstWeight,
    abstain_weight: tally.abstainWeight,
    participants: tally.participants,
    turnout_weight: tally.turnoutWeight,
    quorum_met: tally.quorumMet,
    reason: reason.slice(0, 500),
    authority_basis: issue.authority_basis,
    matter_type: issue.matter_type,
    snapshot,
    snapshot_hash: snapshot.hash,
    prev_hash: snapshot.prevHash,
    scope_chain_key: chainKey,
  });
  if (error) throw new Error(error.message);
  const nowIso = new Date().toISOString();
  await sb.from("meyvanguard_issues").update({
    status: "closed",
    ...(tally.outcome === "passed"
      ? {
          owner_hero_id: issue.owner_hero_id ?? issue.proposer_hero_id,
          execution_status: "mandated",
          mandate_opened_at: issue.mandate_opened_at ?? nowIso,
          mandate_updated_at: nowIso,
        }
      : {}),
  }).eq("id", issue.id);
  return { outcome: tally.outcome, tally };
}
