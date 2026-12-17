import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { heroByUserId, sessionHero, type SessionHero } from "./session";
import { rankFromPoints, RANK_TITLES, CORPS } from "./rank";
import { avatarUrl, reportPhotoUrl, certificateUrl } from "./storage";
import type {
  AcademyData, AcademyModuleLine, ActLine, AgencyData, AllianceData, BadgeLine,
  CallData, CouncilData, CouncilIssue, EventLine, HeroCardData, HeroConsoleData,
  OfficeLine, PoolHero, PostLine, ReportLine, ReportStatus, ServiceLine, SquadDetailData,
  SquadLine, SwordData, VoteChoice, WardDetailData, WardLine,
  OpportunityLine, OpportunityDetailData, HeroDirectoryLine,
} from "./board-types";
import {
  computeMatterTally, loadGovContext, myWeightView, scopeLabelOf, type IssueRow,
} from "./gov-data";
import { GUIDES } from "./academy-content";

export { AI_PROXIES } from "./board-types";
export type {
  AcademyData, AcademyModuleLine, AgencyData, AllianceData, CouncilData, CouncilHero,
  CouncilIssue, EventLine, HeroCardData, HeroConsoleData, PostLine, ReportLine,
  ServiceLine, SquadDetailData, SquadLine, SwordData, WardDetailData, WardLine,
} from "./board-types";

/**
 * Board reads — every number derives from Supabase rows at request
 * time (ledger points → rank, SQL tally incl. delegated weight,
 * signup counts, ward aggregates, notifications). Signed-out landing
 * reads show seeded rows; the seven seat pages sit behind the proxy
 * gate and always resolve a real hero.
 */

function ago(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "1d ago" : `${days}d ago`;
}

type Sb = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function viewerHero(): Promise<SessionHero | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  return heroByUserId(data.user.id);
}

interface DerivedMaps {
  points: Map<string, number>;
  verifiedActs: Map<string, number>;
  endorsementsReceived: Map<string, number>;
}

/** Ledger-derived standing per hero — rank inputs, never stored truth. */
async function derivedMaps(sb: Sb): Promise<DerivedMaps> {
  const [ledgerRes, actsRes, endorseRes] = await Promise.all([
    sb.from("meyvanguard_points_ledger").select("hero_id, points"),
    sb.from("meyvanguard_actions").select("id, hero_id, status"),
    sb.from("meyvanguard_action_endorsements").select("action_id"),
  ]);
  const points = new Map<string, number>();
  for (const l of ledgerRes.data ?? []) points.set(l.hero_id, (points.get(l.hero_id) ?? 0) + l.points);
  const ownerByAction = new Map<string, string>();
  const verifiedActs = new Map<string, number>();
  for (const a of actsRes.data ?? []) {
    ownerByAction.set(a.id, a.hero_id);
    if (a.status === "verified") verifiedActs.set(a.hero_id, (verifiedActs.get(a.hero_id) ?? 0) + 1);
  }
  const endorsementsReceived = new Map<string, number>();
  for (const e of endorseRes.data ?? []) {
    const owner = ownerByAction.get(e.action_id);
    if (owner) endorsementsReceived.set(owner, (endorsementsReceived.get(owner) ?? 0) + 1);
  }
  return { points, verifiedActs, endorsementsReceived };
}

function rankOf(maps: DerivedMaps, heroId: string): string {
  return rankFromPoints(maps.points.get(heroId) ?? 0);
}

async function wardLines(sb: Sb): Promise<WardLine[]> {
  const [wardsRes, heroesRes, actsRes, reportsRes] = await Promise.all([
    sb.from("meyvanguard_wards").select("*").order("sort_order"),
    sb.from("meyvanguard_heroes").select("ward_id"),
    sb.from("meyvanguard_actions").select("ward_id, status, created_at").eq("status", "verified"),
    sb.from("meyvanguard_reports").select("ward_id, status"),
  ]);
  const heroesPerWard = new Map<string, number>();
  for (const h of heroesRes.data ?? []) {
    if (h.ward_id) heroesPerWard.set(h.ward_id, (heroesPerWard.get(h.ward_id) ?? 0) + 1);
  }
  const actsPerWard = new Map<string, number>();
  const recent = new Map<string, number>();
  const prior = new Map<string, number>();
  const now = Date.now();
  const d30 = 30 * 24 * 3600 * 1000;
  for (const a of actsRes.data ?? []) {
    if (!a.ward_id) continue;
    actsPerWard.set(a.ward_id, (actsPerWard.get(a.ward_id) ?? 0) + 1);
    const t = new Date(a.created_at).getTime();
    if (now - t <= d30) recent.set(a.ward_id, (recent.get(a.ward_id) ?? 0) + 1);
    else if (now - t <= 2 * d30) prior.set(a.ward_id, (prior.get(a.ward_id) ?? 0) + 1);
  }
  const openPerWard = new Map<string, number>();
  for (const r of reportsRes.data ?? []) {
    if (r.status !== "resolved") openPerWard.set(r.ward_id, (openPerWard.get(r.ward_id) ?? 0) + 1);
  }
  return (wardsRes.data ?? []).map((w) => {
    const rec = recent.get(w.id) ?? 0;
    const pri = prior.get(w.id) ?? 0;
    const trend = pri === 0 ? (rec > 0 ? `+${rec}` : "—") : `${rec >= pri ? "+" : ""}${Math.round(((rec - pri) / pri) * 100)}%`;
    return {
      id: w.id,
      slug: w.slug,
      name: w.name,
      region: w.region,
      heroes: heroesPerWard.get(w.id) ?? 0,
      acts: actsPerWard.get(w.id) ?? 0,
      trend,
      openReports: openPerWard.get(w.id) ?? 0,
    };
  });
}

async function eventLines(sb: Sb, heroId: string | null, wardId?: string): Promise<EventLine[]> {
  let q = sb
    .from("meyvanguard_events")
    .select("id, title, place, starts_at, ward_id, host_hero_id, meyvanguard_wards(slug, name), meyvanguard_heroes(name)")
    .gte("starts_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
    .order("starts_at")
    .limit(24);
  if (wardId) q = q.eq("ward_id", wardId);
  const [eventsRes, rsvpsRes] = await Promise.all([
    q,
    sb.from("meyvanguard_event_rsvps").select("event_id, hero_id"),
  ]);
  const count = new Map<string, number>();
  const mineSet = new Set<string>();
  for (const r of rsvpsRes.data ?? []) {
    count.set(r.event_id, (count.get(r.event_id) ?? 0) + 1);
    if (r.hero_id === heroId) mineSet.add(r.event_id);
  }
  return (eventsRes.data ?? []).map((e) => {
    const ward = (e as unknown as { meyvanguard_wards?: { slug: string; name: string } | { slug: string; name: string }[] | null }).meyvanguard_wards;
    const w = Array.isArray(ward) ? ward[0] : ward;
    const host = (e as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
    const hostName = (Array.isArray(host) ? host[0] : host)?.name ?? "A hero";
    return {
      id: e.id,
      wardSlug: w?.slug ?? "",
      wardName: w?.name ?? "",
      title: e.title,
      place: e.place,
      startsAt: e.starts_at,
      hostName,
      rsvps: count.get(e.id) ?? 0,
      mine: mineSet.has(e.id),
      isHost: e.host_hero_id === heroId,
    };
  });
}

const REPORT_SELECT =
  "id, detail, status, created_at, hero_id, service_id, ward_id, photo_path, meyvanguard_services(name), reporter:meyvanguard_heroes!hero_id(name), actor:meyvanguard_heroes!last_actor_hero_id(name), meyvanguard_wards(slug, name)";

function reportRows(
  rows: Record<string, unknown>[] | null,
  opts: { heroId: string | null; backCounts: Map<string, number>; myBacks: Set<string> },
): ReportLine[] {
  return (rows ?? []).map((r) => {
    const svc = (r.meyvanguard_services as { name: string } | { name: string }[] | null) ?? null;
    const svcName = (Array.isArray(svc) ? svc[0] : svc)?.name ?? "General";
    const ward = (r.meyvanguard_wards as { slug: string; name: string } | { slug: string; name: string }[] | null) ?? null;
    const w = Array.isArray(ward) ? ward[0] : ward;
    const reporter = (r.reporter as { name: string } | { name: string }[] | null) ?? null;
    const actor = (r.actor as { name: string } | { name: string }[] | null) ?? null;
    const status = String(r.status);
    const mine = r.hero_id === opts.heroId;
    return {
      id: String(r.id),
      serviceId: (r.service_id as string | null) ?? null,
      serviceName: svcName,
      wardSlug: w?.slug ?? "",
      wardName: w?.name ?? "",
      detail: String(r.detail),
      status: status as ReportStatus,
      whenLabel: ago(String(r.created_at)),
      reporterName: (Array.isArray(reporter) ? reporter[0] : reporter)?.name ?? "A hero",
      mine,
      canAdvance: !!opts.heroId && status !== "resolved",
      canReopen: mine && status === "resolved",
      backs: opts.backCounts.get(String(r.id)) ?? 0,
      myBack: opts.myBacks.has(String(r.id)),
      photoUrl: reportPhotoUrl(r.photo_path as string | null),
      lastActorName: (Array.isArray(actor) ? actor[0] : actor)?.name ?? null,
    };
  });
}

export async function getAgencyData(
  opts: { wardSlug?: string; status?: string } = {},
): Promise<AgencyData> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const heroId = viewer?.heroId ?? null;
  const wards = await wardLines(sb);
  const wardSlug = opts.wardSlug ?? "bellville";
  const ward = wards.find((w) => w.slug === wardSlug) ?? wards[0];
  const [servicesRes, allServicesRes, backsRes, reportsRes, events] = await Promise.all([
    sb.from("meyvanguard_services").select("*").eq("ward_id", ward.id).order("sort_order"),
    sb.from("meyvanguard_services").select("*, meyvanguard_wards(slug)").order("sort_order"),
    sb.from("meyvanguard_report_backs").select("service_id, report_id, hero_id"),
    (() => {
      let q = sb.from("meyvanguard_reports").select(REPORT_SELECT).eq("ward_id", ward.id)
        .order("created_at", { ascending: false }).limit(24);
      if (opts.status && opts.status !== "all") q = q.eq("status", opts.status);
      return q;
    })(),
    eventLines(sb, heroId),
  ]);
  const svcBacks = new Map<string, number>();
  const repBacks = new Map<string, number>();
  const mySvcBacks = new Set<string>();
  const myRepBacks = new Set<string>();
  for (const b of backsRes.data ?? []) {
    if (b.service_id) {
      svcBacks.set(b.service_id, (svcBacks.get(b.service_id) ?? 0) + 1);
      if (b.hero_id === heroId) mySvcBacks.add(b.service_id);
    }
    if (b.report_id) {
      repBacks.set(b.report_id, (repBacks.get(b.report_id) ?? 0) + 1);
      if (b.hero_id === heroId) myRepBacks.add(b.report_id);
    }
  }
  const services: ServiceLine[] = (servicesRes.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    status: s.status,
    whenLabel: s.when_label,
    backs: svcBacks.get(s.id) ?? 0,
    mine: mySvcBacks.has(s.id),
    wardId: s.ward_id,
    wardSlug: ward.slug,
  }));
  const reports = reportRows((reportsRes.data ?? []) as Record<string, unknown>[], {
    heroId, backCounts: repBacks, myBacks: myRepBacks,
  });
  const allServices: ServiceLine[] = (allServicesRes.data ?? []).map((s) => {
    const w = (s as unknown as { meyvanguard_wards?: { slug: string } | { slug: string }[] | null }).meyvanguard_wards;
    return {
      id: s.id, name: s.name, status: s.status, whenLabel: s.when_label,
      backs: svcBacks.get(s.id) ?? 0, mine: mySvcBacks.has(s.id),
      wardId: s.ward_id, wardSlug: (Array.isArray(w) ? w[0] : w)?.slug ?? "",
    };
  });
  return {
    ward: { name: ward.name, place: ward.region, heroes: ward.heroes, acts: ward.acts, trend: ward.trend },
    wardSlug: ward.slug,
    services,
    allServices,
    reports,
    signedIn: !!heroId,
    wards,
    events,
    statusFilter: opts.status ?? "all",
  };
}

export async function getWardDetail(slug: string): Promise<WardDetailData | null> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const heroId = viewer?.heroId ?? null;
  const wards = await wardLines(sb);
  const ward = wards.find((w) => w.slug === slug);
  if (!ward) return null;
  const maps = await derivedMaps(sb);
  const [membersRes, servicesRes, reportsRes, officesRes, events, backsRes] = await Promise.all([
    sb.from("meyvanguard_heroes").select("id, slug, name, handle, corps").eq("ward_id", ward.id).order("name"),
    sb.from("meyvanguard_services").select("*").eq("ward_id", ward.id).order("sort_order"),
    sb.from("meyvanguard_reports").select(REPORT_SELECT).eq("ward_id", ward.id).order("created_at", { ascending: false }).limit(24),
    sb.from("meyvanguard_offices").select("office, agency_name, note, meyvanguard_heroes!hero_id(slug, name, ward_id)"),
    eventLines(sb, heroId, ward.id),
    sb.from("meyvanguard_report_backs").select("service_id, report_id, hero_id"),
  ]);
  const repBacks = new Map<string, number>();
  const myRepBacks = new Set<string>();
  const svcBacks = new Map<string, number>();
  const mySvcBacks = new Set<string>();
  for (const b of backsRes.data ?? []) {
    if (b.report_id) { repBacks.set(b.report_id, (repBacks.get(b.report_id) ?? 0) + 1); if (b.hero_id === heroId) myRepBacks.add(b.report_id); }
    if (b.service_id) { svcBacks.set(b.service_id, (svcBacks.get(b.service_id) ?? 0) + 1); if (b.hero_id === heroId) mySvcBacks.add(b.service_id); }
  }
  const officers = (officesRes.data ?? []).flatMap((o) => {
    const h = (o as unknown as { meyvanguard_heroes?: { slug: string; name: string; ward_id: string } | null }).meyvanguard_heroes;
    if (!h) return [];
    if (o.agency_name !== ward.name && h.ward_id !== ward.id) return [];
    return [{ heroName: h.name, heroSlug: h.slug, office: o.office, agencyName: o.agency_name, note: o.note }];
  });
  return {
    ward,
    members: (membersRes.data ?? []).map((m) => ({
      slug: m.slug, name: m.name, handle: m.handle, rank: rankOf(maps, m.id), corps: m.corps,
    })),
    officers,
    services: (servicesRes.data ?? []).map((s) => ({
      id: s.id, name: s.name, status: s.status, whenLabel: s.when_label,
      backs: svcBacks.get(s.id) ?? 0, mine: mySvcBacks.has(s.id), wardId: s.ward_id, wardSlug: ward.slug,
    })),
    reports: reportRows((reportsRes.data ?? []) as Record<string, unknown>[], { heroId, backCounts: repBacks, myBacks: myRepBacks }),
    events,
    signedIn: !!heroId,
  };
}

export async function getCouncilData(): Promise<CouncilData> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const heroId = viewer?.heroId ?? null;
  const maps = await derivedMaps(sb);
  const [issuesRes, votesRes, heroesRes, delegationsRes, decisionsRes, postsRes, proxiesRes, positionsRes, scopeAgenciesRes, scopeAlliancesRes] = await Promise.all([
    sb.from("meyvanguard_issues").select("*").order("sort_order"),
    sb.from("meyvanguard_votes").select("hero_id, issue_id, choice"),
    sb.from("meyvanguard_heroes").select("id, name, handle, town").order("name"),
    heroId
      ? sb.from("meyvanguard_delegations").select("*").eq("hero_id", heroId).is("revoked_at", null).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    sb.from("meyvanguard_decisions").select("outcome, for_weight, against_weight, abstain_weight, participants, turnout_weight, quorum_met, vetoed_by, reason, decided_at, snapshot_hash, matter_type, authority_basis, scope_chain_key, meyvanguard_issues(slug, title, execution_status, owner_hero_id), meyvanguard_heroes(name)").order("decided_at", { ascending: false }),
    sb.from("meyvanguard_issue_posts").select("id, issue_id, hero_id, body, created_at, meyvanguard_heroes(name)").order("created_at", { ascending: true }).limit(200),
    sb.from("meyvanguard_ai_proxies").select("*").order("slug"),
    sb.from("meyvanguard_proxy_positions").select("*"),
    sb.from("meyvanguard_agencies").select("id, name").eq("status", "active").order("name"),
    sb.from("meyvanguard_alliances").select("id, name").order("name"),
  ]);
  const issuesRaw = issuesRes.data ?? [];
  // v2: tallies + weights are computed by the @meymatrix/gov engine in
  // TypeScript (WEIGHT_POLICY_V1) — the legacy SQL tally RPC is retired.
  const ctx = await loadGovContext(sb);
  const views = new Map<string, ReturnType<typeof computeMatterTally>>();
  for (const i of issuesRaw) views.set(i.id, computeMatterTally(ctx, i as unknown as IssueRow));
  const mine = new Map<string, VoteChoice>();
  for (const v of votesRes.data ?? []) if (v.hero_id === heroId) mine.set(v.issue_id, v.choice as VoteChoice);
  const heroName = new Map<string, string>((heroesRes.data ?? []).map((h) => [h.id, h.name]));
  const issues: CouncilIssue[] = issuesRaw.map((i) => {
    const row = i as unknown as IssueRow;
    const view = views.get(i.id);
    const tally = view?.tally;
    const myFactors = view ? myWeightView(view, heroId) : null;
    return {
      id: i.id,
      slug: i.slug,
      title: i.title,
      body: i.body,
      topic: i.topic,
      topicTags: row.topic_tags ?? [],
      status: i.status as CouncilIssue["status"],
      realm: i.realm as CouncilIssue["realm"],
      constitutional: !!i.constitutional,
      matterType: row.matter_type ?? (i.constitutional ? "constitutional" : "advisory"),
      authorityBasis: row.authority_basis ?? "community-voice",
      scopeType: row.scope_type ?? "national",
      scopeLabel: scopeLabelOf(ctx, row),
      adultReserved: !!row.adult_reserved,
      sourceOpportunityId: row.source_opportunity_id ?? null,
      ownerHeroId: row.owner_hero_id ?? null,
      ownerName: row.owner_hero_id ? (heroName.get(row.owner_hero_id) ?? null) : null,
      executionStatus: (row.execution_status as CouncilIssue["executionStatus"]) ?? null,
      executionNote: row.execution_note ?? "",
      mandateOpenedAt: row.mandate_opened_at ?? null,
      mandateUpdatedAt: row.mandate_updated_at ?? null,
      myFactors,
      quorumParticipants: i.quorum_participants,
      quorumWeight: i.quorum_weight,
      closesAt: i.closes_at,
      proposerName: i.proposer_hero_id ? (heroName.get(i.proposer_hero_id) ?? "A hero") : "The roll",
      proposerId: i.proposer_hero_id,
      forWeight: tally?.forWeight ?? 0,
      againstWeight: tally?.againstWeight ?? 0,
      abstainWeight: tally?.abstainWeight ?? 0,
      participants: tally?.participants ?? 0,
      turnoutWeight: tally?.turnoutWeight ?? 0,
      delegatedWeight: view?.delegatedWeight ?? 0,
      directCount: view?.directCount ?? 0,
      quorumMet: tally?.quorumMet ?? false,
      for: tally?.forWeight ?? 0,
      against: tally?.againstWeight ?? 0,
      myChoice: mine.get(i.id) ?? null,
      myWeight: myFactors?.weight ?? null,
    };
  });
  const myDelegations = ((delegationsRes.data ?? []) as Record<string, unknown>[]).map((d) => ({
    id: String(d.id),
    mode: String(d.mode),
    delegateHeroId: (d.delegate_hero_id as string | null) ?? null,
    delegateName: d.delegate_hero_id ? (heroName.get(String(d.delegate_hero_id)) ?? null) : null,
    aiProxy: (d.ai_proxy as string | null) ?? null,
    topic: String(d.topic),
  }));
  const postsByIssue: Record<string, PostLine[]> = {};
  for (const p of postsRes.data ?? []) {
    const h = (p as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
    const name = (Array.isArray(h) ? h[0] : h)?.name ?? "A hero";
    (postsByIssue[p.issue_id] ??= []).push({ id: p.id, heroId: p.hero_id, heroName: name, body: p.body, createdAt: p.created_at });
  }
  const positions = new Map<string, Record<string, VoteChoice>>();
  for (const pp of positionsRes.data ?? []) {
    const m = positions.get(pp.proxy_slug) ?? {};
    m[pp.issue_id] = pp.choice as VoteChoice;
    positions.set(pp.proxy_slug, m);
  }
  const decisions = (decisionsRes.data ?? []).map((d) => {
    const iss = (d as unknown as { meyvanguard_issues?: { slug: string; title: string; execution_status: string | null; owner_hero_id: string | null } | { slug: string; title: string; execution_status: string | null; owner_hero_id: string | null }[] | null }).meyvanguard_issues;
    const i = Array.isArray(iss) ? iss[0] : iss;
    const veto = (d as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
    return {
      issueSlug: i?.slug ?? "",
      issueTitle: i?.title ?? "Issue",
      outcome: d.outcome,
      forWeight: d.for_weight,
      againstWeight: d.against_weight,
      abstainWeight: d.abstain_weight,
      participants: d.participants,
      turnoutWeight: d.turnout_weight,
      quorumMet: d.quorum_met,
      vetoedByName: (Array.isArray(veto) ? veto[0] : veto)?.name ?? null,
      reason: d.reason,
      decidedAt: d.decided_at,
      matterType: (d.matter_type as string | null) ?? null,
      authorityBasis: (d.authority_basis as string | null) ?? null,
      snapshotHash: (d.snapshot_hash as string | null) ?? null,
      scopeChainKey: (d.scope_chain_key as string) ?? "global",
      executionStatus: i?.execution_status ?? null,
      ownerName: i?.owner_hero_id ? (heroName.get(i.owner_hero_id) ?? null) : null,
    };
  });
  const topics = Array.from(new Set(["general", ...issues.map((i) => i.topic)]));
  return {
    issues,
    heroes: (heroesRes.data ?? []).map((h) => ({
      id: h.id, name: h.name, handle: h.handle, town: h.town, rank: rankOf(maps, h.id),
    })),
    myDelegation: myDelegations[0] ?? null,
    myDelegations,
    myHeroId: heroId,
    signedIn: !!heroId,
    isCustodian: !!viewer?.isCustodian,
    isAdmin: !!viewer?.appAdmin,
    scopes: {
      agencies: (scopeAgenciesRes.data ?? []).map((a) => ({ id: a.id, name: a.name })),
      alliances: (scopeAlliancesRes.data ?? []).map((a) => ({ id: a.id, name: a.name })),
    },
    decisions,
    postsByIssue,
    proxies: (proxiesRes.data ?? []).filter((p) => !p.owner_hero_id).map((p) => ({
      slug: p.slug, label: p.label, description: p.description, positions: positions.get(p.slug) ?? {},
    })),
    topics,
  };
}

export async function getCallData(filter: { ward?: string; corps?: string; q?: string } = {}): Promise<CallData> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const heroId = viewer?.heroId ?? null;
  const maps = await derivedMaps(sb);
  const [squadsRes, signupsRes, heroesRes, wardRows] = await Promise.all([
    sb.from("meyvanguard_squads").select("id, name, purpose, looking_for, ward_id, corps, target_size, leader_id, archived_at, meyvanguard_wards(slug, name)").is("archived_at", null).order("sort_order"),
    sb.from("meyvanguard_squad_signups").select("squad_id, hero_id"),
    sb.from("meyvanguard_heroes").select("id, slug, name, handle, town, looking_for, corps, open_to_squad, meyvanguard_wards(name)").eq("open_to_squad", true).order("name"),
    wardLines(sb),
  ]);
  const counts = new Map<string, number>();
  const mineSet = new Set<string>();
  const signupHeroes = new Map<string, Set<string>>();
  for (const s of signupsRes.data ?? []) {
    counts.set(s.squad_id, (counts.get(s.squad_id) ?? 0) + 1);
    if (s.hero_id === heroId) mineSet.add(s.squad_id);
    const set = signupHeroes.get(s.squad_id) ?? new Set<string>();
    set.add(s.hero_id);
    signupHeroes.set(s.squad_id, set);
  }
  const heroById = new Map<string, { name: string; handle: string; town: string }>();
  const squads: SquadLine[] = (squadsRes.data ?? []).map((s) => {
    const ward = (s as unknown as { meyvanguard_wards?: { slug: string; name: string } | { slug: string; name: string }[] | null }).meyvanguard_wards;
    const w = Array.isArray(ward) ? ward[0] : ward;
    const leaderId = s.leader_id as string | null;
    const signups = counts.get(s.id) ?? 0;
    const captainSignedUp = leaderId ? (signupHeroes.get(s.id)?.has(leaderId) ?? false) : false;
    const members = signups + (leaderId && !captainSignedUp ? 1 : 0);
    return {
      id: s.id,
      name: s.name,
      purpose: s.purpose || s.looking_for,
      lookingFor: s.looking_for,
      wardId: s.ward_id,
      wardName: w?.name ?? "",
      wardSlug: w?.slug ?? "",
      corps: s.corps,
      targetSize: s.target_size,
      members,
      openSlots: Math.max(0, s.target_size - members),
      leaderId,
      leaderName: "",
      leaderHandle: "",
      leaderTown: "",
      leaderRank: leaderId ? rankOf(maps, leaderId) : "C",
      signups,
      mine: mineSet.has(s.id),
      isCaptain: leaderId === heroId,
      archived: false,
    };
  });
  // Leader display names from the heroes roll (one pass, no N+1).
  const { data: leaders } = await sb.from("meyvanguard_heroes").select("id, name, handle, town").in("id", squads.map((s) => s.leaderId).filter(Boolean) as string[]);
  for (const l of leaders ?? []) heroById.set(l.id, l);
  for (const s of squads) {
    const l = s.leaderId ? heroById.get(s.leaderId) : undefined;
    s.leaderName = l?.name ?? "A hero";
    s.leaderHandle = l?.handle ?? "";
    s.leaderTown = l?.town ?? "";
  }
  const q = (filter.q ?? "").trim().toLowerCase();
  const filtered = squads.filter((s) => {
    if (filter.ward && s.wardSlug !== filter.ward) return false;
    if (filter.corps && s.corps !== filter.corps) return false;
    if (q && !`${s.name} ${s.purpose} ${s.lookingFor} ${s.leaderName}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const pool: PoolHero[] = (heroesRes.data ?? []).map((h) => {
    const ward = (h as unknown as { meyvanguard_wards?: { name: string } | { name: string }[] | null }).meyvanguard_wards;
    return {
      id: h.id, slug: h.slug, name: h.name, handle: h.handle, town: h.town,
      rank: rankOf(maps, h.id), lookingFor: h.looking_for,
      wardName: (Array.isArray(ward) ? ward[0] : ward)?.name ?? h.town,
      corps: h.corps,
    };
  });
  return {
    squads: filtered,
    signedIn: !!heroId,
    wards: wardRows,
    pool,
    corpsList: [...CORPS],
    filter: { ward: filter.ward ?? "", corps: filter.corps ?? "", q: filter.q ?? "" },
  };
}

export async function getSquadDetail(id: string): Promise<SquadDetailData | null> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const heroId = viewer?.heroId ?? null;
  const maps = await derivedMaps(sb);
  const { data: squad } = await sb
    .from("meyvanguard_squads")
    .select("*, meyvanguard_wards(slug, name)")
    .eq("id", id)
    .maybeSingle();
  if (!squad) return null;
  const [signupsRes, postsRes] = await Promise.all([
    sb.from("meyvanguard_squad_signups").select("hero_id, meyvanguard_heroes(name, handle)").eq("squad_id", id),
    sb.from("meyvanguard_squad_posts").select("id, hero_id, body, created_at, meyvanguard_heroes(name)").eq("squad_id", id).order("created_at", { ascending: true }).limit(100),
  ]);
  const ward = (squad as unknown as { meyvanguard_wards?: { slug: string; name: string } | { slug: string; name: string }[] | null }).meyvanguard_wards;
  const w = Array.isArray(ward) ? ward[0] : ward;
  const leaderId = squad.leader_id as string | null;
  const members: SquadDetailData["members"] = [];
  const { data: leader } = leaderId
    ? await sb.from("meyvanguard_heroes").select("id, name, handle").eq("id", leaderId).maybeSingle()
    : { data: null };
  if (leader) members.push({ heroId: leader.id, name: leader.name, handle: leader.handle, rank: rankOf(maps, leader.id), isCaptain: true });
  let isMember = leaderId === heroId;
  for (const s of signupsRes.data ?? []) {
    if (s.hero_id === heroId) isMember = true;
    if (leaderId && s.hero_id === leaderId) continue; // captain already listed once
    const h = (s as unknown as { meyvanguard_heroes?: { name: string; handle: string } | { name: string; handle: string }[] | null }).meyvanguard_heroes;
    const hh = Array.isArray(h) ? h[0] : h;
    members.push({ heroId: s.hero_id, name: hh?.name ?? "A hero", handle: hh?.handle ?? "", rank: rankOf(maps, s.hero_id), isCaptain: false });
  }
  const signups = (signupsRes.data ?? []).length;
  const captainSignedUp = leaderId ? (signupsRes.data ?? []).some((s) => s.hero_id === leaderId) : false;
  const memberCount = signups + (leaderId && !captainSignedUp ? 1 : 0);
  const line: SquadLine = {
    id: squad.id, name: squad.name, purpose: squad.purpose || squad.looking_for,
    lookingFor: squad.looking_for, wardId: squad.ward_id, wardName: w?.name ?? "", wardSlug: w?.slug ?? "",
    corps: squad.corps, targetSize: squad.target_size, members: memberCount,
    openSlots: Math.max(0, squad.target_size - memberCount),
    leaderId, leaderName: leader?.name ?? "A hero", leaderHandle: leader?.handle ?? "", leaderTown: "",
    leaderRank: leaderId ? rankOf(maps, leaderId) : "C", signups,
    mine: (signupsRes.data ?? []).some((s) => s.hero_id === heroId),
    isCaptain: leaderId === heroId, archived: !!squad.archived_at,
  };
  return {
    squad: line,
    members,
    posts: (postsRes.data ?? []).map((p) => {
      const h = (p as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
      return { id: p.id, heroId: p.hero_id, heroName: (Array.isArray(h) ? h[0] : h)?.name ?? "A hero", body: p.body, createdAt: p.created_at };
    }),
    isMember,
    signedIn: !!heroId,
    myHeroId: heroId,
  };
}

export async function getAcademyData(): Promise<AcademyData> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  let subjectId = viewer?.heroId ?? null;
  let subjectIsMentor = !!viewer?.isMentor;
  if (!subjectId) {
    const { data } = await sb.from("meyvanguard_heroes").select("id, name, is_mentor").eq("slug", "nomsa-d").maybeSingle();
    subjectId = data?.id ?? null;
    subjectIsMentor = !!data?.is_mentor;
  }
  const [modulesRes, progressRes, stepsRes, questionsRes, certsRes, subjectRes] = await Promise.all([
    sb.from("meyvanguard_modules").select("*").order("sort_order"),
    subjectId
      ? sb.from("meyvanguard_module_progress").select("*").eq("hero_id", subjectId)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    sb.from("meyvanguard_module_steps").select("id, module_id, sort_order, title, body").order("sort_order"),
    sb.from("meyvanguard_quiz_questions").select("id, module_id, sort_order, prompt, choices").order("sort_order"),
    subjectId
      ? sb.from("meyvanguard_certificates").select("*").eq("hero_id", subjectId).order("issued_at", { ascending: false })
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    subjectId
      ? sb.from("meyvanguard_heroes").select("name").eq("id", subjectId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const stepsByModule = new Map<string, typeof stepsRes.data>();
  for (const s of stepsRes.data ?? []) {
    const arr = stepsByModule.get(s.module_id) ?? [];
    arr.push(s);
    stepsByModule.set(s.module_id, arr);
  }
  const questionsByModule = new Map<string, typeof questionsRes.data>();
  for (const q of questionsRes.data ?? []) {
    const arr = questionsByModule.get(q.module_id) ?? [];
    arr.push(q);
    questionsByModule.set(q.module_id, arr);
  }
  const byModule = new Map<string, Record<string, unknown>>();
  for (const p of (progressRes.data ?? []) as Record<string, unknown>[]) byModule.set(String(p.module_id), p);
  const now = Date.now();
  let previousDone = true;
  const reviewsDue: AcademyData["reviewsDue"] = [];
  let completedCount = 0;
  const modules: AcademyModuleLine[] = (modulesRes.data ?? []).map((m) => {
    const prog = byModule.get(m.id);
    const steps = (stepsByModule.get(m.id) ?? []).map((s) => ({
      sortOrder: s.sort_order, title: s.title, body: s.body,
      viewed: ((prog?.viewed_steps as number[] | undefined) ?? []).includes(s.sort_order),
    }));
    const viewedCount = steps.filter((s) => s.viewed).length;
    const completed = !!prog?.completed_at;
    if (completed) completedCount += 1;
    const locked = !previousDone && !completed;
    const state = completed ? "done" : locked ? "locked" : prog ? "active" : "todo";
    const nextReviewAt = (prog?.next_review_at as string | null) ?? null;
    const reviewDue = completed && !!nextReviewAt && new Date(nextReviewAt).getTime() <= now;
    if (reviewDue) reviewsDue.push({ n: m.n, title: m.title, moduleId: m.id });
    const line: AcademyModuleLine = {
      id: m.id, n: m.n, title: m.title, minutes: m.minutes, body: m.body, unlock: m.unlock,
      state: state as AcademyModuleLine["state"],
      pct: completed ? 100 : steps.length ? Math.round((viewedCount / steps.length) * 100) : 0,
      steps,
      viewedCount,
      totalSteps: steps.length,
      questions: (questionsByModule.get(m.id) ?? []).map((q) => ({
        id: q.id, sortOrder: q.sort_order, prompt: q.prompt, choices: q.choices as string[],
      })),
      quizBest: Number(prog?.quiz_best ?? 0),
      quizAttempts: Number(prog?.quiz_attempts ?? 0),
      nextReviewAt,
      reviewDue,
      reviewStage: Number(prog?.review_stage ?? 0),
    };
    previousDone = completed;
    return line;
  });
  let mentorPanel: AcademyData["mentorPanel"] = null;
  if (subjectIsMentor) {
    const { data: recent } = await sb
      .from("meyvanguard_module_progress")
      .select("completed_at, quiz_best, quiz_attempts, meyvanguard_heroes(name), meyvanguard_modules(title)")
      .or("completed_at.not.is.null,quiz_attempts.gt.0")
      .order("last_quiz_at", { ascending: false, nullsFirst: false })
      .limit(40);
    mentorPanel = [];
    for (const r of recent ?? []) {
      const h = (r as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
      const mod = (r as unknown as { meyvanguard_modules?: { title: string } | { title: string }[] | null }).meyvanguard_modules;
      const heroName = (Array.isArray(h) ? h[0] : h)?.name ?? "A hero";
      const title = (Array.isArray(mod) ? mod[0] : mod)?.title ?? "Module";
      if (r.completed_at) mentorPanel.push({ heroName, moduleTitle: title, kind: "completed", whenLabel: ago(r.completed_at) });
      else if (r.quiz_attempts > 0 && r.quiz_best < 70) mentorPanel.push({ heroName, moduleTitle: title, kind: `quiz ${r.quiz_best}% — needs a hand`, whenLabel: "in progress" });
      if (mentorPanel.length >= 8) break;
    }
  }
  const total = modules.length || 1;
  return {
    modules,
    signedIn: !!viewer,
    certificates: (certsRes.data ?? []).map((c) => ({
      code: c.code, track: c.track, fileUrl: certificateUrl(c.file_path), issuedAt: c.issued_at,
    })),
    reviewsDue,
    subjectName: subjectRes.data?.name ?? null,
    isMentor: subjectIsMentor,
    mentorPanel,
    trackPct: Math.round((completedCount / total) * 100),
  };
}

export async function getAllianceData(): Promise<AllianceData> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const [agenciesRes, linksRes, alliancesRes, membersRes, campaignsRes, heroesRes, actsRes, postsRes] = await Promise.all([
    sb.from("meyvanguard_agencies").select("*").neq("status", "archived").order("created_at"),
    sb.from("meyvanguard_agency_links").select("agency_a_id, agency_b_id"),
    sb.from("meyvanguard_alliances").select("*").order("created_at"),
    sb.from("meyvanguard_alliance_members").select("alliance_id, agency_id, status"),
    sb.from("meyvanguard_campaigns").select("*, meyvanguard_alliances(name), meyvanguard_agencies(name), meyvanguard_heroes!host_hero_id(name)").order("created_at", { ascending: false }),
    sb.from("meyvanguard_heroes").select("ward_id"),
    sb.from("meyvanguard_actions").select("ward_id, campaign_id, status"),
    sb.from("meyvanguard_alliance_posts").select("id, alliance_id, hero_id, body, created_at, meyvanguard_heroes(name)").order("created_at", { ascending: true }).limit(300),
  ]);
  const slugById = new Map<string, string>((agenciesRes.data ?? []).map((a) => [a.id, a.slug]));
  const heroesPerWard = new Map<string, number>();
  for (const h of heroesRes.data ?? []) if (h.ward_id) heroesPerWard.set(h.ward_id, (heroesPerWard.get(h.ward_id) ?? 0) + 1);
  const actsPerWard = new Map<string, number>();
  const actsPerCampaign = new Map<string, number>();
  for (const a of actsRes.data ?? []) {
    if (a.status !== "verified") continue;
    if (a.ward_id) actsPerWard.set(a.ward_id, (actsPerWard.get(a.ward_id) ?? 0) + 1);
    if (a.campaign_id) actsPerCampaign.set(a.campaign_id, (actsPerCampaign.get(a.campaign_id) ?? 0) + 1);
  }
  const allianceName = new Map<string, string>((alliancesRes.data ?? []).map((a) => [a.id, a.name]));
  const memberCount = new Map<string, number>();
  const alliancesOf = new Map<string, string[]>();
  for (const m of membersRes.data ?? []) {
    if (m.status === "member") memberCount.set(m.alliance_id, (memberCount.get(m.alliance_id) ?? 0) + 1);
    const name = allianceName.get(m.alliance_id);
    if (name) alliancesOf.set(m.agency_id, [...(alliancesOf.get(m.agency_id) ?? []), name]);
  }
  const founderById = new Map<string, string>();
  const founderIds = (agenciesRes.data ?? []).map((a) => a.founder_hero_id).filter(Boolean) as string[];
  if (founderIds.length) {
    const { data } = await sb.from("meyvanguard_heroes").select("id, name").in("id", founderIds);
    for (const h of data ?? []) founderById.set(h.id, h.name);
  }
  const wardNameById = new Map<string, string>();
  const { data: wardRows } = await sb.from("meyvanguard_wards").select("id, name");
  for (const w of wardRows ?? []) wardNameById.set(w.id, w.name);
  return {
    nodes: (agenciesRes.data ?? []).map((a) => ({
      id: a.id, slug: a.slug, label: a.name, x: a.x, y: a.y, kind: a.kind, status: a.status,
    })),
    edges: ((linksRes.data ?? []).flatMap((l) => {
      const a = slugById.get(l.agency_a_id);
      const b = slugById.get(l.agency_b_id);
      return a && b ? [[a, b] as [string, string]] : [];
    })),
    agencies: (agenciesRes.data ?? []).map((a) => ({
      id: a.id, slug: a.slug, name: a.name, kind: a.kind, status: a.status, purpose: a.purpose,
      wardName: a.ward_id ? (wardNameById.get(a.ward_id) ?? null) : null,
      placeLabel: [a.suburb, a.city, a.province].filter(Boolean).join(" · ") || (a.ward_id ? (wardNameById.get(a.ward_id) ?? "") : ""),
      members: a.ward_id ? (heroesPerWard.get(a.ward_id) ?? 0) : 0,
      acts: a.ward_id ? (actsPerWard.get(a.ward_id) ?? 0) : 0,
      founderName: a.founder_hero_id ? (founderById.get(a.founder_hero_id) ?? null) : null,
      alliances: alliancesOf.get(a.id) ?? [],
    })),
    alliances: (alliancesRes.data ?? []).map((a) => ({
      id: a.id, slug: a.slug, name: a.name, purpose: a.purpose, members: memberCount.get(a.id) ?? 0,
    })),
    postsByAlliance: (() => {
      const byAlliance: Record<string, { id: string; heroName: string; body: string; createdAt: string }[]> = {};
      for (const p of postsRes.data ?? []) {
        const h = (p as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
        const list = byAlliance[p.alliance_id] ?? [];
        list.push({
          id: p.id,
          heroName: (Array.isArray(h) ? h[0] : h)?.name ?? "A hero",
          body: p.body,
          createdAt: p.created_at,
        });
        byAlliance[p.alliance_id] = list;
      }
      return byAlliance;
    })(),
    campaigns: (campaignsRes.data ?? []).map((c) => {
      const al = (c as unknown as { meyvanguard_alliances?: { name: string } | { name: string }[] | null }).meyvanguard_alliances;
      const ag = (c as unknown as { meyvanguard_agencies?: { name: string } | { name: string }[] | null }).meyvanguard_agencies;
      const host = (c as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
      const scope = (Array.isArray(al) ? al[0] : al)?.name ?? (Array.isArray(ag) ? ag[0] : ag)?.name ?? "Ward";
      return {
        id: c.id, title: c.title, purpose: c.purpose, scope,
        pooledActs: actsPerCampaign.get(c.id) ?? 0,
        hostName: (Array.isArray(host) ? host[0] : host)?.name ?? null,
      };
    }),
    signedIn: !!viewer,
    myHeroId: viewer?.heroId ?? null,
  };
}

async function actLines(sb: Sb, heroIdFilter: string | null, viewerId: string | null): Promise<ActLine[]> {
  let q = sb
    .from("meyvanguard_actions")
    .select("id, hero_id, title, kind, detail, tags, points, status, quorum, created_at, ward_id, campaign_id, meyvanguard_heroes(slug, name), meyvanguard_wards(name), meyvanguard_campaigns(title)")
    .order("created_at", { ascending: false })
    .limit(60);
  if (heroIdFilter) q = q.eq("hero_id", heroIdFilter);
  const [actsRes, endorseRes] = await Promise.all([
    q,
    sb.from("meyvanguard_action_endorsements").select("action_id, hero_id"),
  ]);
  const counts = new Map<string, number>();
  const mine = new Set<string>();
  for (const e of endorseRes.data ?? []) {
    counts.set(e.action_id, (counts.get(e.action_id) ?? 0) + 1);
    if (e.hero_id === viewerId) mine.add(e.action_id);
  }
  return (actsRes.data ?? []).map((a) => {
    const h = (a as unknown as { meyvanguard_heroes?: { slug: string; name: string } | { slug: string; name: string }[] | null }).meyvanguard_heroes;
    const hh = Array.isArray(h) ? h[0] : h;
    const w = (a as unknown as { meyvanguard_wards?: { name: string } | { name: string }[] | null }).meyvanguard_wards;
    const c = (a as unknown as { meyvanguard_campaigns?: { title: string } | { title: string }[] | null }).meyvanguard_campaigns;
    return {
      id: a.id, title: a.title, kind: a.kind, detail: a.detail, tags: a.tags ?? [],
      points: a.points, status: a.status, quorum: a.quorum,
      endorsements: counts.get(a.id) ?? 0,
      mine: a.hero_id === viewerId,
      myEndorsement: mine.has(a.id),
      heroId: a.hero_id, heroName: hh?.name ?? "A hero", wardName: (Array.isArray(w) ? w[0] : w)?.name ?? "",
      heroSlug: hh?.slug ?? "", createdLabel: ago(a.created_at),
      campaignTitle: (Array.isArray(c) ? c[0] : c)?.title ?? null,
    };
  });
}

export async function getHeroCard(slug: string): Promise<HeroCardData | null> {
  const sb = await createServerSupabaseClient();
  const maps = await derivedMaps(sb);
  const { data: hero } = await sb
    .from("meyvanguard_heroes")
    .select("*, meyvanguard_wards(slug, name)")
    .eq("slug", slug)
    .maybeSingle();
  if (!hero) return null;
  const [badgesRes, heroBadgesRes, officesRes, acts] = await Promise.all([
    sb.from("meyvanguard_badges").select("*").order("sort_order"),
    sb.from("meyvanguard_hero_badges").select("*").eq("hero_id", hero.id),
    sb.from("meyvanguard_offices").select("*").eq("hero_id", hero.id).order("started_on", { ascending: false }),
    actLines(sb, hero.id, null),
  ]);
  const earned = new Map<string, string>();
  for (const hb of heroBadgesRes.data ?? []) earned.set(hb.badge_id, hb.awarded_at);
  const ward = (hero as unknown as { meyvanguard_wards?: { slug: string; name: string } | { slug: string; name: string }[] | null }).meyvanguard_wards;
  const w = Array.isArray(ward) ? ward[0] : ward;
  const points = maps.points.get(hero.id) ?? 0;
  const rank = rankFromPoints(points);
  return {
    id: hero.id, slug: hero.slug, name: hero.name, displayName: hero.display_name || hero.name,
    handle: hero.handle, town: hero.town, skill: hero.skill, lookingFor: hero.looking_for,
    wardName: w?.name ?? hero.town, wardSlug: w?.slug ?? null, corps: hero.corps,
    avatarUrl: avatarUrl(hero.avatar_path),
    points,
    verifiedActs: maps.verifiedActs.get(hero.id) ?? 0,
    endorsementsReceived: maps.endorsementsReceived.get(hero.id) ?? 0,
    rank, rankTitle: RANK_TITLES[rank] ?? "Recruit",
    badges: (badgesRes.data ?? []).map((b) => ({
      slug: b.slug, label: b.label, description: b.description,
      awardedAt: earned.get(b.id) ?? null, earned: earned.has(b.id),
    })),
    offices: (officesRes.data ?? []).map((o): OfficeLine => ({
      office: o.office, agencyName: o.agency_name, startedOn: o.started_on, endedOn: o.ended_on, note: o.note,
    })),
    acts,
    isCustodian: !!hero.is_custodian, isMentor: !!hero.is_mentor,
    openToSquad: !!hero.open_to_squad,
    memberSince: hero.created_at,
  };
}

export async function getHeroConsole(): Promise<HeroConsoleData | null> {
  const hero = await sessionHero();
  if (!hero) return null;
  const sb = await createServerSupabaseClient();
  const maps = await derivedMaps(sb);
  // Rebuild card with viewer-relative endorsement state.
  const card = await getHeroCardById(sb, hero, maps);
  const wards = await wardLines(sb);
  const pending = (await actLines(sb, null, hero.heroId)).filter((a) => a.status === "pending");
  return { card, userId: hero.userId, wards, pendingActs: pending, signedIn: true };
}

async function getHeroCardById(sb: Sb, hero: SessionHero, maps: DerivedMaps): Promise<HeroCardData> {
  const { data: row } = await sb
    .from("meyvanguard_heroes")
    .select("*, meyvanguard_wards(slug, name)")
    .eq("id", hero.heroId)
    .maybeSingle();
  const base = row ?? ({} as Record<string, never>);
  const [badgesRes, heroBadgesRes, officesRes, acts] = await Promise.all([
    sb.from("meyvanguard_badges").select("*").order("sort_order"),
    sb.from("meyvanguard_hero_badges").select("*").eq("hero_id", hero.heroId),
    sb.from("meyvanguard_offices").select("*").eq("hero_id", hero.heroId).order("started_on", { ascending: false }),
    actLines(sb, hero.heroId, hero.heroId),
  ]);
  const earned = new Map<string, string>();
  for (const hb of heroBadgesRes.data ?? []) earned.set(hb.badge_id, hb.awarded_at);
  const ward = (base as unknown as { meyvanguard_wards?: { slug: string; name: string } | { slug: string; name: string }[] | null }).meyvanguard_wards;
  const w = Array.isArray(ward) ? ward[0] : ward;
  const points = maps.points.get(hero.heroId) ?? 0;
  const rank = rankFromPoints(points);
  return {
    id: hero.heroId, slug: String(base.slug ?? ""), name: hero.name, displayName: hero.displayName,
    handle: hero.handle, town: String(base.town ?? ""), skill: String(base.skill ?? ""),
    lookingFor: hero.lookingFor, wardName: w?.name ?? "", wardSlug: w?.slug ?? null, corps: hero.corps,
    avatarUrl: avatarUrl(hero.avatarPath), points,
    verifiedActs: maps.verifiedActs.get(hero.heroId) ?? 0,
    endorsementsReceived: maps.endorsementsReceived.get(hero.heroId) ?? 0,
    rank, rankTitle: RANK_TITLES[rank] ?? "Recruit",
    badges: (badgesRes.data ?? []).map((b) => ({
      slug: b.slug, label: b.label, description: b.description,
      awardedAt: earned.get(b.id) ?? null, earned: earned.has(b.id),
    })),
    offices: (officesRes.data ?? []).map((o): OfficeLine => ({
      office: o.office, agencyName: o.agency_name, startedOn: o.started_on, endedOn: o.ended_on, note: o.note,
    })),
    acts,
    isCustodian: hero.isCustodian, isMentor: hero.isMentor,
    openToSquad: !!(base as unknown as { open_to_squad?: boolean }).open_to_squad,
    memberSince: String(base.created_at ?? new Date().toISOString()),
  };
}

export async function getSwordData(): Promise<SwordData> {
  const hero = await sessionHero();
  const sb = await createServerSupabaseClient();
  if (!hero) {
    return {
      signedIn: false, heroId: null, heroName: "", rank: "C", points: 0, wardName: "", wardSlug: null,
      proxy: null, account: null, mandates: [], myOpportunities: [],
      myVotes: [], delegations: [], openIssuesClosingSoon: [], squads: [],
      academy: { continueN: null, continueTitle: null, dueReviews: 0, certificates: 0, trackPct: 0 },
      reports: [], counts: { openIssues: 0, dueReviews: 0, openReportsWard: 0, pendingActs: 0, unread: 0 },
      notifications: [], badges: [], memberSince: "",
    };
  }
  const maps = await derivedMaps(sb);
  const points = maps.points.get(hero.heroId) ?? 0;
  const [votesRes, delegationsRes, issuesRes, signupsRes, ledRes, progressRes, certsRes, ownedReportsRes, backedRes, notificationsRes, badgesRes, heroBadgesRes, heroRowRes, academyModulesRes] = await Promise.all([
    sb.from("meyvanguard_votes").select("choice, meyvanguard_issues(slug, title, status)").eq("hero_id", hero.heroId),
    sb.from("meyvanguard_delegations").select("*").eq("hero_id", hero.heroId).is("revoked_at", null).order("created_at", { ascending: false }),
    sb.from("meyvanguard_issues").select("slug, title, closes_at").eq("status", "open").order("closes_at", { ascending: true, nullsFirst: false }),
    sb.from("meyvanguard_squad_signups").select("squad_id, meyvanguard_squads(name)").eq("hero_id", hero.heroId),
    sb.from("meyvanguard_squads").select("id, name").eq("leader_id", hero.heroId).is("archived_at", null),
    sb.from("meyvanguard_module_progress").select("module_id, completed_at, next_review_at, meyvanguard_modules(n, title, sort_order)").eq("hero_id", hero.heroId),
    sb.from("meyvanguard_certificates").select("id").eq("hero_id", hero.heroId),
    sb.from("meyvanguard_reports").select("id, detail, status, hero_id, meyvanguard_services(name)").eq("hero_id", hero.heroId).order("created_at", { ascending: false }).limit(8),
    sb.from("meyvanguard_report_backs").select("report_id").eq("hero_id", hero.heroId).not("report_id", "is", null),
    sb.from("meyvanguard_notifications").select("*").eq("recipient_hero_id", hero.heroId).order("created_at", { ascending: false }).limit(30),
    sb.from("meyvanguard_badges").select("*").order("sort_order"),
    sb.from("meyvanguard_hero_badges").select("*").eq("hero_id", hero.heroId),
    sb.from("meyvanguard_heroes").select("created_at, meyvanguard_wards(name, slug)").eq("id", hero.heroId).maybeSingle(),
    sb.from("meyvanguard_modules").select("id, n, title").order("sort_order"),
  ]);
  const heroNameMap = new Map<string, string>();
  const delegateIds = (delegationsRes.data ?? []).map((d) => d.delegate_hero_id).filter(Boolean) as string[];
  if (delegateIds.length) {
    const { data } = await sb.from("meyvanguard_heroes").select("id, name").in("id", delegateIds);
    for (const h of data ?? []) heroNameMap.set(h.id, h.name);
  }
  // Squad last activity from thread posts.
  const squadIds = [
    ...((signupsRes.data ?? []).map((s) => s.squad_id)),
    ...((ledRes.data ?? []).map((s) => s.id)),
  ];
  const lastActivity = new Map<string, string>();
  if (squadIds.length) {
    const { data: posts } = await sb.from("meyvanguard_squad_posts").select("squad_id, created_at").in("squad_id", squadIds).order("created_at", { ascending: false }).limit(60);
    for (const p of posts ?? []) if (!lastActivity.has(p.squad_id)) lastActivity.set(p.squad_id, ago(p.created_at));
  }
  const squads: SwordData["squads"] = [];
  const seenSquad = new Set<string>();
  for (const s of ledRes.data ?? []) {
    squads.push({ id: s.id, name: s.name, role: "Captain", lastActivity: lastActivity.get(s.id) ?? null });
    seenSquad.add(s.id);
  }
  for (const s of signupsRes.data ?? []) {
    if (seenSquad.has(s.squad_id)) continue;
    const sq = (s as unknown as { meyvanguard_squads?: { name: string } | { name: string }[] | null }).meyvanguard_squads;
    squads.push({ id: s.squad_id, name: (Array.isArray(sq) ? sq[0] : sq)?.name ?? "Squad", role: "Member", lastActivity: lastActivity.get(s.squad_id) ?? null });
    seenSquad.add(s.squad_id);
  }
  const progress = progressRes.data ?? [];
  const doneIds = new Set(progress.filter((p) => p.completed_at).map((p) => p.module_id));
  const nextModule = (academyModulesRes.data ?? []).find((m) => !doneIds.has(m.id));
  const dueReviews = progress.filter((p) => !p.next_review_at ? false : new Date(p.next_review_at as string).getTime() <= Date.now() && p.completed_at).length;
  const backedIds = ((backedRes.data ?? []).map((b) => b.report_id).filter(Boolean)) as string[];
  let backedReports: typeof ownedReportsRes.data = [];
  if (backedIds.length) {
    const { data } = await sb.from("meyvanguard_reports").select("id, detail, status, hero_id, meyvanguard_services(name)").in("id", backedIds).limit(8);
    backedReports = data ?? [];
  }
  const reportMap = new Map<string, { id: string; serviceName: string; status: string; mine: boolean; detail: string }>();
  for (const r of [...(ownedReportsRes.data ?? []), ...(backedReports ?? [])]) {
    const svc = (r as unknown as { meyvanguard_services?: { name: string } | { name: string }[] | null }).meyvanguard_services;
    reportMap.set(r.id, {
      id: r.id,
      serviceName: (Array.isArray(svc) ? svc[0] : svc)?.name ?? "General",
      status: r.status,
      mine: r.hero_id === hero.heroId,
      detail: r.detail,
    });
  }
  const [openIssuesCountRes, openReportsWardRes, pendingActsRes] = await Promise.all([
    sb.from("meyvanguard_issues").select("id", { count: "exact", head: true }).eq("status", "open"),
    hero.wardId
      ? sb.from("meyvanguard_reports").select("id", { count: "exact", head: true }).eq("ward_id", hero.wardId).neq("status", "resolved")
      : Promise.resolve({ count: 0 }),
    sb.from("meyvanguard_actions").select("id", { count: "exact", head: true }).eq("status", "pending").neq("hero_id", hero.heroId),
  ]);
  const earnedBadges = new Map<string, string>();
  for (const hb of heroBadgesRes.data ?? []) earnedBadges.set(hb.badge_id, hb.awarded_at);
  const wardRow = (heroRowRes.data as unknown as { created_at: string; meyvanguard_wards?: { name: string; slug: string } | { name: string; slug: string }[] | null } | null);
  const wardJoin = wardRow?.meyvanguard_wards;
  const wardObj = Array.isArray(wardJoin) ? wardJoin[0] : wardJoin;
  const notifications = notificationsRes.data ?? [];
  // v2 (PLAN P3): personal proxy, account fields, mandates, opportunities.
  const [proxyRowRes, publicProxyRes, publicPositionsRes, mandatesRes, myOppRequestedRes, myOppRespondedRes] = await Promise.all([
    sb.from("meyvanguard_ai_proxies").select("*").eq("owner_hero_id", hero.heroId).maybeSingle(),
    sb.from("meyvanguard_ai_proxies").select("*").is("owner_hero_id", null).order("slug"),
    sb.from("meyvanguard_proxy_positions").select("*"),
    sb.from("meyvanguard_issues").select("slug, title, execution_status").eq("owner_hero_id", hero.heroId).eq("status", "closed").order("closes_at", { ascending: false }).limit(12),
    sb.from("meyvanguard_opportunities").select("id, title, status").eq("requester_hero_id", hero.heroId).order("created_at", { ascending: false }).limit(12),
    sb.from("meyvanguard_opportunity_responders").select("role, meyvanguard_opportunities(id, title, status)").eq("hero_id", hero.heroId).order("joined_at", { ascending: false }).limit(12),
  ]);
  const publicPositions = new Map<string, Record<string, VoteChoice>>();
  for (const pp of publicPositionsRes.data ?? []) {
    const m = publicPositions.get(pp.proxy_slug) ?? {};
    m[pp.issue_id] = pp.choice as VoteChoice;
    publicPositions.set(pp.proxy_slug, m);
  }
  const myProxyRow = proxyRowRes.data as { enabled?: boolean; topic_positions?: Record<string, VoteChoice>; suggestions?: { topic: string; choice: VoteChoice; basedOn: number }[] } | null;
  const myOpportunities: SwordData["myOpportunities"] = [
    ...(myOppRequestedRes.data ?? []).map((o) => ({ id: o.id, title: o.title, status: o.status, role: "asked for help" })),
  ];
  for (const r of myOppRespondedRes.data ?? []) {
    const opp = (r as unknown as { meyvanguard_opportunities?: { id: string; title: string; status: string } | { id: string; title: string; status: string }[] | null }).meyvanguard_opportunities;
    const o = Array.isArray(opp) ? opp[0] : opp;
    if (o) myOpportunities.push({ id: o.id, title: o.title, status: o.status, role: r.role === "owner" ? "driving it" : "helping" });
  }
  return {
    signedIn: true,
    heroId: hero.heroId,
    heroName: hero.displayName,
    rank: rankFromPoints(points),
    points,
    wardName: wardObj?.name ?? "",
    wardSlug: wardObj?.slug ?? hero.wardSlug,
    proxy: {
      enabled: !!myProxyRow?.enabled,
      valuesText: ((proxyRowRes.data as { values_text?: string } | null)?.values_text ?? ""),
      topicPositions: (myProxyRow?.topic_positions ?? {}) as Record<string, VoteChoice>,
      suggestions: Array.isArray(myProxyRow?.suggestions) ? myProxyRow.suggestions : [],
      publicProxies: (publicProxyRes.data ?? []).map((p) => ({
        slug: p.slug, label: p.label, description: p.description, positions: publicPositions.get(p.slug) ?? {},
      })),
    },
    account: {
      birthYear: hero.birthYear,
      ageYears: hero.ageYears,
      province: hero.province,
      city: hero.city,
      suburb: hero.suburb,
      publicBio: hero.publicBio,
      showHandleOnly: hero.showHandleOnly,
      appAdmin: hero.appAdmin,
      handle: hero.handle,
      name: hero.name,
    },
    mandates: (mandatesRes.data ?? []).map((m) => ({ slug: m.slug, title: m.title, executionStatus: m.execution_status })),
    myOpportunities,
    myVotes: (votesRes.data ?? []).map((v) => {
      const i = (v as unknown as { meyvanguard_issues?: { slug: string; title: string; status: string } | { slug: string; title: string; status: string }[] | null }).meyvanguard_issues;
      const ii = Array.isArray(i) ? i[0] : i;
      return { slug: ii?.slug ?? "", title: ii?.title ?? "Issue", choice: v.choice, status: ii?.status ?? "open" };
    }),
    delegations: (delegationsRes.data ?? []).map((d) => ({
      id: d.id, mode: d.mode, delegateHeroId: d.delegate_hero_id,
      delegateName: d.delegate_hero_id ? (heroNameMap.get(d.delegate_hero_id) ?? null) : null,
      aiProxy: d.ai_proxy, topic: d.topic,
    })),
    openIssuesClosingSoon: (issuesRes.data ?? []).slice(0, 5).map((i) => ({ slug: i.slug, title: i.title, closesAt: i.closes_at })),
    squads,
    academy: {
      continueN: nextModule?.n ?? null,
      continueTitle: nextModule?.title ?? null,
      dueReviews,
      certificates: (certsRes.data ?? []).length,
      trackPct: (academyModulesRes.data?.length ?? 0) ? Math.round((doneIds.size / (academyModulesRes.data?.length ?? 1)) * 100) : 0,
    },
    reports: [...reportMap.values()].slice(0, 8),
    counts: {
      openIssues: openIssuesCountRes.count ?? (issuesRes.data?.length ?? 0),
      dueReviews,
      openReportsWard: openReportsWardRes.count ?? 0,
      pendingActs: pendingActsRes.count ?? 0,
      unread: notifications.filter((n) => !n.read_at).length,
    },
    notifications: notifications.map((n) => ({
      id: n.id, kind: n.kind, subject: n.subject, link: n.link, read: !!n.read_at, whenLabel: ago(n.created_at),
    })),
    badges: (badgesRes.data ?? []).map((b): BadgeLine => ({
      slug: b.slug, label: b.label, description: b.description,
      awardedAt: earnedBadges.get(b.id) ?? null, earned: earnedBadges.has(b.id),
    })),
    memberSince: wardRow?.created_at ?? "",
  };
}

/* ------------------------------------------------------------------ *
 * v2 reads (PLAN P4–P8): opportunities (Call), hero directory, guides.
 * ------------------------------------------------------------------ */

type OppRow = {
  id: string; kind: string; title: string; detail: string; urgency: string;
  needed_by: string | null; status: string; province: string; city: string; suburb: string;
  agency_id: string | null; requester_hero_id: string; source_issue_id: string | null;
  created_at: string;
};

async function opportunityLines(sb: Sb, heroId: string | null): Promise<OpportunityLine[]> {
  const [oppRes, respondersRes, heroesRes, agenciesRes, issuesRes] = await Promise.all([
    sb.from("meyvanguard_opportunities").select("*").order("created_at", { ascending: false }).limit(60),
    sb.from("meyvanguard_opportunity_responders").select("*"),
    sb.from("meyvanguard_heroes").select("id, name"),
    sb.from("meyvanguard_agencies").select("id, name"),
    sb.from("meyvanguard_issues").select("id, slug, title"),
  ]);
  const heroName = new Map<string, string>((heroesRes.data ?? []).map((h) => [h.id, h.name]));
  const agencyName = new Map<string, string>((agenciesRes.data ?? []).map((a) => [a.id, a.name]));
  const issueById = new Map<string, { slug: string; title: string }>((issuesRes.data ?? []).map((i) => [i.id, { slug: i.slug, title: i.title }]));
  const respondersByOpp = new Map<string, { heroId: string; name: string; role: string }[]>();
  for (const r of respondersRes.data ?? []) {
    const list = respondersByOpp.get(r.opportunity_id) ?? [];
    list.push({ heroId: r.hero_id, name: heroName.get(r.hero_id) ?? "A hero", role: r.role });
    respondersByOpp.set(r.opportunity_id, list);
  }
  return ((oppRes.data ?? []) as OppRow[]).map((o) => {
    const responders = respondersByOpp.get(o.id) ?? [];
    const src = o.source_issue_id ? issueById.get(o.source_issue_id) : undefined;
    const place = [o.suburb, o.city, o.province].filter(Boolean).join(" · ");
    return {
      id: o.id,
      kind: o.kind as OpportunityLine["kind"],
      title: o.title,
      detail: o.detail,
      urgency: o.urgency as OpportunityLine["urgency"],
      neededBy: o.needed_by,
      status: o.status as OpportunityLine["status"],
      placeLabel: place || (o.agency_id ? (agencyName.get(o.agency_id) ?? "") : ""),
      agencyId: o.agency_id,
      agencyName: o.agency_id ? (agencyName.get(o.agency_id) ?? null) : null,
      requesterId: o.requester_hero_id,
      requesterName: heroName.get(o.requester_hero_id) ?? "A hero",
      responders,
      responderCount: responders.length,
      mine: o.requester_hero_id === heroId,
      isResponder: responders.some((r) => r.heroId === heroId),
      iAmOwner: responders.some((r) => r.heroId === heroId && r.role === "owner"),
      sourceIssueSlug: src?.slug ?? null,
      sourceIssueTitle: src?.title ?? null,
      createdLabel: ago(o.created_at),
    };
  });
}

export async function getOpportunitiesData(): Promise<{
  opportunities: OpportunityLine[];
  signedIn: boolean;
  myHeroId: string | null;
  agencies: { id: string; name: string }[];
}> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const [opportunities, agenciesRes] = await Promise.all([
    opportunityLines(sb, viewer?.heroId ?? null),
    sb.from("meyvanguard_agencies").select("id, name").eq("status", "active").order("name"),
  ]);
  return {
    opportunities,
    signedIn: !!viewer,
    myHeroId: viewer?.heroId ?? null,
    agencies: (agenciesRes.data ?? []).map((a) => ({ id: a.id, name: a.name })),
  };
}

export async function getOpportunityDetail(id: string): Promise<OpportunityDetailData | null> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const lines = await opportunityLines(sb, viewer?.heroId ?? null);
  const opportunity = lines.find((o) => o.id === id);
  if (!opportunity) return null;
  const { data: updatesRes } = await sb
    .from("meyvanguard_opportunity_updates")
    .select("id, hero_id, body, created_at, meyvanguard_heroes(name)")
    .eq("opportunity_id", id)
    .order("created_at", { ascending: true });
  const updates = (updatesRes ?? []).map((u) => {
    const h = (u as unknown as { meyvanguard_heroes?: { name: string } | { name: string }[] | null }).meyvanguard_heroes;
    return {
      id: u.id,
      heroId: u.hero_id,
      heroName: (Array.isArray(h) ? h[0] : h)?.name ?? "A hero",
      body: u.body,
      createdAt: u.created_at,
    };
  });
  return { opportunity, updates, signedIn: !!viewer, myHeroId: viewer?.heroId ?? null };
}

export async function getHeroDirectory(): Promise<HeroDirectoryLine[]> {
  const sb = await createServerSupabaseClient();
  const maps = await derivedMaps(sb);
  const { data } = await sb
    .from("meyvanguard_heroes")
    .select("id, slug, name, display_name, handle, town, province, city, suburb, looking_for, open_to_squad, meyvanguard_wards(name)")
    .order("name");
  return (data ?? []).map((h) => {
    const ward = (h as unknown as { meyvanguard_wards?: { name: string } | { name: string }[] | null }).meyvanguard_wards;
    const wardName = (Array.isArray(ward) ? ward[0] : ward)?.name ?? "";
    const place = [h.suburb, h.city, h.province].filter(Boolean).join(" · ");
    const acts = maps.verifiedActs.get(h.id) ?? 0;
    return {
      id: h.id,
      slug: h.slug,
      name: h.name,
      displayName: h.display_name || h.name,
      handle: h.handle,
      placeLabel: place || h.town || wardName,
      province: h.province ?? "",
      city: h.city ?? "",
      wardName,
      verifiedActs: acts,
      actsRank: acts >= 40 ? "S" : acts >= 15 ? "A" : acts >= 5 ? "B" : "C",
      lookingFor: h.looking_for ?? "",
      openToHelp: !!h.open_to_squad,
    };
  });
}

export async function getAcademyGuidesData(): Promise<{
  guides: { id: string; title: string; summary: string; minutes: number; kind: "guide" | "reference"; read: boolean; completed: boolean }[];
  signedIn: boolean;
}> {
  const sb = await createServerSupabaseClient();
  const viewer = await viewerHero();
  const progress = new Map<string, { read: boolean; completed: boolean }>();
  if (viewer) {
    const { data } = await sb.from("meyvanguard_academy_progress").select("guide_id, read_at, completed_at").eq("hero_id", viewer.heroId);
    for (const p of data ?? []) {
      progress.set(p.guide_id, { read: !!p.read_at, completed: !!p.completed_at });
    }
  }
  return {
    guides: GUIDES.map((g) => ({
      id: g.id,
      title: g.title,
      summary: g.summary,
      minutes: g.minutes,
      kind: g.kind === "reference" ? ("reference" as const) : ("guide" as const),
      read: progress.get(g.id)?.read ?? false,
      completed: progress.get(g.id)?.completed ?? false,
    })),
    signedIn: !!viewer,
  };
}

export { CORPS };
