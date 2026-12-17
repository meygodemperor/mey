import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { fetchCommonsPhoto } from "./commons";
import { myHero } from "./session";
import type {
  ApplicationRow,
  CampaignRow,
  DeedRow,
  DeedView,
  LedgerRow,
  NotificationRow,
  PlaceView,
  ProfileRow,
  RankingView,
  SquadRow,
  SquadView,
} from "./types";

/**
 * Server data layer — every read behind the pages. Rank/level/streak come
 * from the meyhero_hero_stats SQL view (ledger sums), never from columns;
 * deed photos resolve live from Wikimedia Commons by keyword, fail-soft.
 */

type Client = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function client(): Promise<Client> {
  return createServerSupabaseClient();
}

export async function getProfileBySlug(slug: string): Promise<ProfileRow | null> {
  const sb = await client();
  const { data } = await sb.from("meyhero_profiles").select("*").eq("slug", slug).maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

interface StatsRow {
  hero_id: string;
  all_points: number;
  week_points: number;
  verified_mints: number;
  streak_days: number;
  level: number;
}

/** The board, derived in SQL: stats view joined to profiles, heroes only. */
export async function getRankings(): Promise<RankingView[]> {
  const sb = await client();
  const [{ data: stats }, { data: profiles }] = await Promise.all([
    sb.from("meyhero_rankings").select("*"),
    sb.from("meyhero_profiles").select("*"),
  ]);
  const byId = new Map(((profiles ?? []) as ProfileRow[]).map((p) => [p.id, p]));
  return ((stats ?? []) as StatsRow[])
    .map((s) => byId.get(s.hero_id))
    .filter((p): p is ProfileRow => Boolean(p))
    .map((hero) => {
      const s = (stats as StatsRow[]).find((x) => x.hero_id === hero.id) as StatsRow;
      return {
        hero,
        all_points: s.all_points,
        week_points: s.week_points,
        verified_mints: s.verified_mints,
        streak_days: s.streak_days,
        level: s.level,
      };
    })
    .sort((a, b) => b.all_points - a.all_points);
}

export async function getMyRanking(): Promise<RankingView | null> {
  const me = await myHero();
  if (!me) return null;
  const sb = await client();
  const { data } = await sb.from("meyhero_hero_stats").select("*").eq("hero_id", me.id).maybeSingle();
  if (!data) return null;
  const s = data as StatsRow;
  return {
    hero: me,
    all_points: s.all_points,
    week_points: s.week_points,
    verified_mints: s.verified_mints,
    streak_days: s.streak_days,
    level: s.level,
  };
}

export async function getLedgerForHero(heroId: string): Promise<LedgerRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyhero_ledger")
    .select("*")
    .eq("hero_id", heroId)
    .order("created_at", { ascending: false });
  return (data ?? []) as LedgerRow[];
}

async function enrichDeeds(rows: DeedRow[], myHeroId: string | null): Promise<DeedView[]> {
  const sb = await client();
  const authorIds = [...new Set(rows.map((r) => r.author_id))];
  const deedIds = rows.map((r) => r.id);
  const [{ data: authors }, { data: attestations }] = await Promise.all([
    authorIds.length
      ? sb.from("meyhero_profiles").select("*").in("id", authorIds)
      : Promise.resolve({ data: [] as ProfileRow[] }),
    deedIds.length
      ? sb.from("meyhero_attestations").select("deed_id,hero_id").in("deed_id", deedIds)
      : Promise.resolve({ data: [] }),
  ]);
  const authorMap = new Map(((authors ?? []) as ProfileRow[]).map((p) => [p.id, p]));
  const counts = new Map<string, { n: number; mine: boolean }>();
  for (const a of (attestations ?? []) as Array<{ deed_id: string; hero_id: string }>) {
    const c = counts.get(a.deed_id) ?? { n: 0, mine: false };
    c.n += 1;
    if (myHeroId && a.hero_id === myHeroId) c.mine = true;
    counts.set(a.deed_id, c);
  }
  // Commons resolution is concurrency-capped (≤3 in flight, unique
  // queries only) — an unbounded Promise.all fan-out trips Commons'
  // burst limits (empty pages, 429s) and every miss re-asks anyway
  // (misses are never cached; see commons.ts).
  const commonsQueries = [
    ...new Set(
      rows
        .filter((r) => !(r.photo_source === "upload" && r.photo_url) && r.commons_query)
        .map((r) => r.commons_query),
    ),
  ];
  const commonsByQuery = new Map<string, Awaited<ReturnType<typeof fetchCommonsPhoto>>>();
  const POOL = 3;
  let nextQuery = 0;
  async function drainCommons(): Promise<void> {
    while (nextQuery < commonsQueries.length) {
      const q = commonsQueries[nextQuery++];
      commonsByQuery.set(q, await fetchCommonsPhoto(q));
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(POOL, commonsQueries.length) }, () => drainCommons()),
  );

  return rows.map((row) => {
    const author = authorMap.get(row.author_id);
    let photo: DeedView["photo"] = null;
    if (row.photo_source === "upload" && row.photo_url) {
      photo = { url: row.photo_url, credit: row.photo_credit || "Deed proof" };
    } else if (row.commons_query) {
      const hit = commonsByQuery.get(row.commons_query) ?? null;
      if (hit) photo = { url: hit.url, credit: hit.credit };
    }
    if (!photo && row.photo_url) photo = { url: row.photo_url, credit: row.photo_credit };
    const c = counts.get(row.id) ?? { n: 0, mine: false };
    return {
      ...row,
      author: author as ProfileRow,
      attests: c.n,
      iAttested: c.mine,
      photo,
    };
  });
}

export async function getDeeds(
  opts: { authorId?: string; status?: string; limit?: number } = {},
): Promise<DeedView[]> {
  const me = await myHero();
  const sb = await client();
  let q = sb.from("meyhero_deeds").select("*").order("created_at", { ascending: false });
  if (opts.authorId) q = q.eq("author_id", opts.authorId);
  if (opts.status) q = q.eq("status", opts.status);
  if (opts.limit) q = q.limit(opts.limit);
  const { data } = await q;
  return enrichDeeds((data ?? []) as DeedRow[], me?.id ?? null);
}

export async function getVerifiedDeeds(limit = 30): Promise<DeedView[]> {
  return getDeeds({ status: "verified", limit });
}

export async function getPlaces(): Promise<PlaceView[]> {
  const deeds = await getDeeds({ limit: 200 });
  const byPlace = new Map<string, DeedView[]>();
  for (const d of deeds) {
    const key = d.place.trim() || "Elsewhere";
    const arr = byPlace.get(key) ?? [];
    arr.push(d);
    byPlace.set(key, arr);
  }
  return [...byPlace.entries()]
    .map(([place, list]) => ({
      place,
      deeds: list.length,
      verified: list.filter((d) => d.status === "verified").length,
      latest: list.slice(0, 3),
    }))
    .sort((a, b) => b.deeds - a.deeds);
}

export async function getCampaigns(): Promise<CampaignRow[]> {
  const sb = await client();
  const { data } = await sb.from("meyhero_campaigns").select("*").order("created_at");
  return (data ?? []) as CampaignRow[];
}

export async function getApplications(status?: string): Promise<ApplicationRow[]> {
  const sb = await client();
  let q = sb.from("meyhero_applications").select("*").order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data } = await q;
  return (data ?? []) as ApplicationRow[];
}

export async function getSquads(): Promise<SquadView[]> {
  const me = await myHero();
  const sb = await client();
  const [{ data: squads }, { data: campaigns }, { data: signups }, { data: profiles }] =
    await Promise.all([
      sb.from("meyhero_squads").select("*").order("name"),
      sb.from("meyhero_campaigns").select("id,title"),
      sb.from("meyhero_squad_signups").select("*"),
      sb.from("meyhero_profiles").select("*"),
    ]);
  const profileMap = new Map(((profiles ?? []) as ProfileRow[]).map((p) => [p.id, p]));
  const campaignMap = new Map(
    ((campaigns ?? []) as Array<{ id: string; title: string }>).map((c) => [c.id, c.title]),
  );
  const rows = (signups ?? []) as Array<{ squad_id: string; hero_id: string }>;
  return ((squads ?? []) as SquadRow[]).map((s) => ({
    ...s,
    campaignTitle: s.campaign_id ? (campaignMap.get(s.campaign_id) ?? "") : "",
    members: rows
      .filter((r) => r.squad_id === s.id)
      .map((r) => profileMap.get(r.hero_id))
      .filter((p): p is ProfileRow => Boolean(p)),
    iJoined: me ? rows.some((r) => r.squad_id === s.id && r.hero_id === me.id) : false,
  }));
}

export async function getNotifications(heroId: string): Promise<NotificationRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyhero_notifications")
    .select("*")
    .eq("hero_id", heroId)
    .order("created_at", { ascending: false })
    .limit(30);
  return (data ?? []) as NotificationRow[];
}
