import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { heroByUserId } from "./session";
import type { AcademyData, AcademyModuleLine, AgencyData, CouncilData, CouncilHero, ReportLine, SquadLine, ServiceLine } from "./board-types";

export { AI_PROXIES } from "./board-types";
export type { AcademyData, AcademyModuleLine, AgencyData, CouncilData, CouncilHero, CouncilIssue, ReportLine, ServiceLine, SquadLine } from "./board-types";

/**
 * Board reads — every number on the boards derives from Supabase rows
 * at request time (tallies, signup counts, back counts, progress
 * states). Signed-out viewers read the public board; the Academy
 * sample state comes from the seeded demo hero nomsa-d when nobody
 * is signed in (real rows, one-tap seat to act).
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

async function viewerHeroId(): Promise<{ heroId: string | null; rank: string | null }> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return { heroId: null, rank: null };
  const hero = await heroByUserId(data.user.id);
  return { heroId: hero?.heroId ?? null, rank: hero?.rank ?? null };
}

export async function getAgencyData(): Promise<AgencyData> {
  const sb = await createServerSupabaseClient();
  const { heroId, rank } = await viewerHeroId();
  const [wardRes, servicesRes, backsRes, reportsRes] = await Promise.all([
    sb.from("meyvanguard_wards").select("*").eq("slug", "bellville").maybeSingle(),
    sb.from("meyvanguard_services").select("*").order("sort_order"),
    sb.from("meyvanguard_report_backs").select("service_id, hero_id"),
    sb
      .from("meyvanguard_reports")
      .select("id, detail, status, created_at, hero_id, meyvanguard_services(name), meyvanguard_heroes(name)")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);
  const ward = wardRes.data;
  const backRows = backsRes.data ?? [];
  const backCount = new Map<string, number>();
  for (const b of backRows) backCount.set(b.service_id, (backCount.get(b.service_id) ?? 0) + 1);
  const myBacks = new Set(backRows.filter((b) => b.hero_id === heroId).map((b) => b.service_id));
  const services: ServiceLine[] = (servicesRes.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    status: s.status,
    whenLabel: s.when_label,
    backs: backCount.get(s.id) ?? 0,
    mine: myBacks.has(s.id),
  }));
  const canAdvanceRank = rank === "S" || rank === "A";
  const reports: ReportLine[] = (reportsRes.data ?? []).map((r) => {
    const svcRaw = (r as unknown as { meyvanguard_services?: { name: string } | { name: string }[] | null }).meyvanguard_services;
    const svc = Array.isArray(svcRaw) ? svcRaw[0] : svcRaw;
    return {
      id: r.id,
      serviceName: svc?.name ?? "General",
      detail: r.detail,
      status: r.status,
      whenLabel: ago(r.created_at),
      canAdvance: !!heroId && (r.hero_id === heroId || canAdvanceRank),
    };
  });
  return {
    ward: {
      name: ward?.name ?? "Bellville",
      place: ward?.region ?? "Ward · Cape Town Metro",
      heroes: ward?.heroes_count ?? 0,
      acts: ward?.acts_count ?? 0,
      trend: ward?.trend ?? "",
    },
    services,
    reports,
    signedIn: !!heroId,
  };
}

export async function getCouncilData(): Promise<CouncilData> {
  const sb = await createServerSupabaseClient();
  const { heroId } = await viewerHeroId();
  const [issuesRes, votesRes, heroesRes, delegationRes] = await Promise.all([
    sb.from("meyvanguard_issues").select("*").order("sort_order"),
    sb.from("meyvanguard_votes").select("hero_id, issue_id, choice"),
    sb.from("meyvanguard_heroes").select("id, name, handle, town, rank").order("name"),
    heroId
      ? sb
          .from("meyvanguard_delegations")
          .select("*")
          .eq("hero_id", heroId)
          .is("revoked_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const tallies = new Map<string, { for: number; against: number }>();
  const mine = new Map<string, "for" | "against">();
  for (const v of votesRes.data ?? []) {
    const t = tallies.get(v.issue_id) ?? { for: 0, against: 0 };
    if (v.choice === "for") t.for += 1;
    else t.against += 1;
    tallies.set(v.issue_id, t);
    if (v.hero_id === heroId) mine.set(v.issue_id, v.choice as "for" | "against");
  }
  const d = delegationRes.data as
    | { mode: string; delegate_hero_id: string | null; ai_proxy: string | null; topic: string }
    | null;
  return {
    issues: (issuesRes.data ?? []).map((i) => ({
      slug: i.slug,
      title: i.title,
      body: i.body,
      topic: i.topic,
      for: tallies.get(i.id)?.for ?? 0,
      against: tallies.get(i.id)?.against ?? 0,
      myChoice: mine.get(i.id) ?? null,
    })),
    heroes: (heroesRes.data ?? []) as CouncilHero[],
    myDelegation: d
      ? { mode: d.mode, delegateHeroId: d.delegate_hero_id, aiProxy: d.ai_proxy, topic: d.topic }
      : null,
    myHeroId: heroId,
    signedIn: !!heroId,
  };
}

export async function getCallData(): Promise<{ squads: SquadLine[]; signedIn: boolean }> {
  const sb = await createServerSupabaseClient();
  const { heroId } = await viewerHeroId();
  const [squadsRes, signupsRes] = await Promise.all([
    sb
      .from("meyvanguard_squads")
      .select("id, name, looking_for, leader:meyvanguard_heroes!leader_id(name, handle, town, rank)")
      .order("sort_order"),
    sb.from("meyvanguard_squad_signups").select("squad_id, hero_id"),
  ]);
  const counts = new Map<string, number>();
  const mineSet = new Set<string>();
  for (const s of signupsRes.data ?? []) {
    counts.set(s.squad_id, (counts.get(s.squad_id) ?? 0) + 1);
    if (s.hero_id === heroId) mineSet.add(s.squad_id);
  }
  const squads: SquadLine[] = (squadsRes.data ?? []).map((s) => {
    const leader = (s as unknown as { leader?: { name: string; handle: string; town: string; rank: string } | null }).leader;
    return {
      id: s.id,
      name: s.name,
      lookingFor: s.looking_for,
      leaderName: leader?.name ?? "A hero",
      leaderHandle: leader?.handle ?? "",
      leaderTown: leader?.town ?? "",
      leaderRank: leader?.rank ?? "C",
      signups: counts.get(s.id) ?? 0,
      mine: mineSet.has(s.id),
    };
  });
  return { squads, signedIn: !!heroId };
}

export async function getAcademyData(): Promise<AcademyData> {
  const sb = await createServerSupabaseClient();
  const { heroId } = await viewerHeroId();
  let subjectId = heroId;
  if (!subjectId) {
    const { data } = await sb.from("meyvanguard_heroes").select("id").eq("slug", "nomsa-d").maybeSingle();
    subjectId = data?.id ?? null;
  }
  const [modulesRes, progressRes] = await Promise.all([
    sb.from("meyvanguard_modules").select("*").order("sort_order"),
    subjectId
      ? sb.from("meyvanguard_module_progress").select("*").eq("hero_id", subjectId)
      : Promise.resolve({ data: [] as { module_id: string; started_at: string; completed_at: string | null }[] }),
  ]);
  const byModule = new Map<string, { completed: boolean; started: boolean }>();
  for (const p of progressRes.data ?? []) {
    byModule.set(p.module_id, { completed: !!p.completed_at, started: true });
  }
  let previousDone = true;
  const modules: AcademyModuleLine[] = (modulesRes.data ?? []).map((m) => {
    const prog = byModule.get(m.id);
    const locked = !previousDone;
    const state = prog?.completed ? "done" : locked ? "locked" : prog?.started ? "active" : "todo";
    const line: AcademyModuleLine = {
      id: m.id,
      n: m.n,
      title: m.title,
      minutes: m.minutes,
      body: m.body,
      unlock: m.unlock,
      state: state as AcademyModuleLine["state"],
      pct: prog?.completed ? 100 : prog?.started ? 55 : 0,
    };
    previousDone = !!prog?.completed;
    return line;
  });
  return { modules, signedIn: !!heroId };
}
