import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { fetchCommonsPhoto } from "./commons";
import { summarizeLedger } from "./impact";
import type {
  BadgeRow,
  ChallengeRow,
  DeedRow,
  DeedView,
  HeroRow,
  HeroScore,
  LedgerRow,
  NotificationRow,
  ObjectiveRow,
  ReactionKind,
} from "./types";

/**
 * Server data layer — every read behind the pages. Impact Scores are
 * summed from meyheroix_impact_ledger here (never read from a column);
 * deed photos resolve live from Wikimedia Commons by keyword, fail-soft.
 */

type Client = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function client(): Promise<Client> {
  return createServerSupabaseClient();
}

export async function getCurrentUser() {
  const sb = await client();
  const { data } = await sb.auth.getUser();
  return data.user;
}

export async function getMyHero(userId?: string): Promise<HeroRow | null> {
  const uid = userId ?? (await getCurrentUser())?.id;
  if (!uid) return null;
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_profiles")
    .select("*")
    .eq("user_id", uid)
    .maybeSingle();
  return (data as HeroRow | null) ?? null;
}

export async function getHeroes(): Promise<HeroRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_profiles")
    .select("*")
    .order("display_name");
  return (data ?? []) as HeroRow[];
}

export async function getHeroBySlug(slug: string): Promise<HeroRow | null> {
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_profiles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  return (data as HeroRow | null) ?? null;
}

export async function getLedgerForHero(heroId: string): Promise<LedgerRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_impact_ledger")
    .select("*")
    .eq("hero_id", heroId)
    .order("created_at", { ascending: false });
  return (data ?? []) as LedgerRow[];
}

/** All ledger rows in one light pass — leaderboard + rails derive from this. */
export async function getAllLedger(): Promise<LedgerRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_impact_ledger")
    .select("hero_id,kind,points");
  return (data ?? []) as LedgerRow[];
}

export async function getHeroScore(hero: HeroRow, ledger?: LedgerRow[]): Promise<HeroScore> {
  const rows = ledger ?? (await getLedgerForHero(hero.id));
  const { total, byKind } = summarizeLedger(rows);
  const sb = await client();
  const [{ count: deeds }, { count: challenges }] = await Promise.all([
    sb.from("meyheroix_deeds").select("id", { count: "exact", head: true }).eq("hero_id", hero.id),
    sb
      .from("meyheroix_challenge_progress")
      .select("id", { count: "exact", head: true })
      .eq("hero_id", hero.id)
      .eq("status", "completed"),
  ]);
  return { hero, total, byKind, deeds: deeds ?? 0, challengesCompleted: challenges ?? 0 };
}

export async function getLeaderboard(): Promise<HeroScore[]> {
  const [heroes, ledger] = await Promise.all([getHeroes(), getAllLedger()]);
  const scores = await Promise.all(
    heroes.map((h) => getHeroScore(h, ledger.filter((r) => r.hero_id === h.id))),
  );
  return scores.sort((a, b) => b.total - a.total);
}

export async function getHeroBadges(heroId: string): Promise<BadgeRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_hero_badges")
    .select("badge_id, meyheroix_badges (*)")
    .eq("hero_id", heroId);
  const rows = (data ?? []) as Array<{ meyheroix_badges: BadgeRow | BadgeRow[] | null }>;
  const badges = rows
    .map((r) => (Array.isArray(r.meyheroix_badges) ? r.meyheroix_badges[0] : r.meyheroix_badges))
    .filter((b): b is BadgeRow => Boolean(b));
  return badges.sort((a, b) => a.sort - b.sort);
}

interface EnrichOpts {
  myHeroId?: string | null;
}

async function enrichDeeds(rows: DeedRow[], opts: EnrichOpts = {}): Promise<DeedView[]> {
  const sb = await client();
  const heroIds = [...new Set(rows.map((r) => r.hero_id))];
  const deedIds = rows.map((r) => r.id);
  const [{ data: heroes }, { data: reactions }] = await Promise.all([
    heroIds.length
      ? sb.from("meyheroix_profiles").select("*").in("id", heroIds)
      : Promise.resolve({ data: [] as HeroRow[] }),
    deedIds.length
      ? sb.from("meyheroix_deed_reactions").select("*").in("deed_id", deedIds)
      : Promise.resolve({ data: [] }),
  ]);
  const heroMap = new Map(((heroes ?? []) as HeroRow[]).map((h) => [h.id, h]));
  const counts = new Map<string, { support: number; inspired: number; mine: ReactionKind[] }>();
  for (const r of (reactions ?? []) as Array<{ deed_id: string; actor_id: string; kind: ReactionKind }>) {
    const c = counts.get(r.deed_id) ?? { support: 0, inspired: 0, mine: [] };
    if (r.kind === "support") c.support += 1;
    else c.inspired += 1;
    if (opts.myHeroId && r.actor_id === opts.myHeroId) c.mine.push(r.kind);
    counts.set(r.deed_id, c);
  }
  return Promise.all(
    rows.map(async (row) => {
      const hero = heroMap.get(row.hero_id);
      let photo: DeedView["photo"] = null;
      if (row.photo_source === "upload" && row.photo_url) {
        photo = { url: row.photo_url, credit: row.photo_credit || "Hero photo" };
      } else if (row.commons_query) {
        const hit = await fetchCommonsPhoto(row.commons_query);
        if (hit) photo = { url: hit.url, credit: hit.credit };
      }
      if (!photo && row.photo_url) photo = { url: row.photo_url, credit: row.photo_credit };
      const c = counts.get(row.id) ?? { support: 0, inspired: 0, mine: [] as ReactionKind[] };
      return {
        ...row,
        hero: hero as HeroRow,
        photo,
        supports: c.support,
        inspired: c.inspired,
        myReactions: c.mine,
      };
    }),
  );
}

export async function getDeeds(opts: { category?: string; heroId?: string; limit?: number } = {}): Promise<DeedView[]> {
  const my = await getMyHero();
  const sb = await client();
  let q = sb.from("meyheroix_deeds").select("*").order("created_at", { ascending: false });
  if (opts.category) q = q.eq("category", opts.category);
  if (opts.heroId) q = q.eq("hero_id", opts.heroId);
  if (opts.limit) q = q.limit(opts.limit);
  const { data } = await q;
  return enrichDeeds((data ?? []) as DeedRow[], { myHeroId: my?.id ?? null });
}

export async function getDeedById(id: string): Promise<DeedView | null> {
  const my = await getMyHero();
  const sb = await client();
  const { data } = await sb.from("meyheroix_deeds").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const [view] = await enrichDeeds([data as DeedRow], { myHeroId: my?.id ?? null });
  return view ?? null;
}

export interface ChallengeView extends ChallengeRow {
  objectives: ObjectiveRow[];
  totalObjectivePoints: number;
  photo: { url: string; credit: string } | null;
  acceptedCount: number;
  completedCount: number;
  myProgress: { status: string; doneObjectiveIds: string[] } | null;
}

export async function getChallenges(): Promise<ChallengeView[]> {
  const my = await getMyHero();
  const sb = await client();
  const [{ data: challenges }, { data: objectives }, { data: progress }] = await Promise.all([
    sb.from("meyheroix_challenges").select("*").order("sort"),
    sb.from("meyheroix_objectives").select("*").order("sort"),
    sb.from("meyheroix_challenge_progress").select("*"),
  ]);
  const objs = (objectives ?? []) as ObjectiveRow[];
  const allProgress = (progress ?? []) as Array<{ hero_id: string; challenge_id: string; status: string; id: string }>;
  let myDone = new Map<string, string[]>();
  if (my) {
    const { data: op } = await sb
      .from("meyheroix_objective_progress")
      .select("objective_id")
      .eq("hero_id", my.id);
    for (const r of (op ?? []) as Array<{ objective_id: string }>) {
      const arr = myDone.get("all") ?? [];
      arr.push(r.objective_id);
      myDone.set("all", arr);
    }
  }
  return Promise.all(
    ((challenges ?? []) as ChallengeRow[]).map(async (c) => {
      const mine = my ? allProgress.find((p) => p.hero_id === my.id && p.challenge_id === c.id) : undefined;
      const hit = c.commons_query ? await fetchCommonsPhoto(c.commons_query) : null;
      const myObjs = objs.filter((o) => o.challenge_id === c.id);
      return {
        ...c,
        objectives: myObjs,
        totalObjectivePoints: myObjs.reduce((s, o) => s + o.points, 0),
        photo: hit ? { url: hit.url, credit: hit.credit } : c.photo_url ? { url: c.photo_url, credit: "" } : null,
        acceptedCount: allProgress.filter((p) => p.challenge_id === c.id).length,
        completedCount: allProgress.filter((p) => p.challenge_id === c.id && p.status === "completed").length,
        myProgress: mine
          ? { status: mine.status, doneObjectiveIds: myDone.get("all") ?? [] }
          : null,
      };
    }),
  );
}

export async function getChallengeBySlug(slug: string): Promise<ChallengeView | null> {
  const all = await getChallenges();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getNotifications(heroId: string): Promise<NotificationRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyheroix_notifications")
    .select("*")
    .eq("hero_id", heroId)
    .order("created_at", { ascending: false })
    .limit(60);
  return (data ?? []) as NotificationRow[];
}
