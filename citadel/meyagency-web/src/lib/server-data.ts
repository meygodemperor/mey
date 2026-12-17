import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { fetchCommonsPhoto } from "./commons";
import { myProfile } from "./session";
import type {
  AcceptanceRow,
  AcceptanceView,
  AttestationRow,
  CrewRow,
  CrewView,
  HeroStatsRow,
  LedgerRow,
  ObjectiveRow,
  PlaceView,
  PoolView,
  ProfileRow,
  QuestRow,
  QuestView,
  RankingView,
  SettlementRow,
  SigningRow,
  SigningView,
  StakeRow,
  WorldRow,
  WorldView,
} from "./types";

/**
 * Server data layer — every read behind the pages. Balances, earned and
 * the leaderboard derive from the append-only ledger via the
 * meyagency_balances / meyagency_hero_stats SQL views, never from
 * columns. World/quest covers resolve live from Wikimedia Commons by
 * keyword, fail-soft (misses render the arcade plate instead).
 */

type Client = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function client(): Promise<Client> {
  return createServerSupabaseClient();
}

/** Commons resolution, concurrency-capped (≤3 in flight, unique queries). */
async function resolveCommons(
  queries: string[],
): Promise<Map<string, { url: string; credit: string } | null>> {
  const unique = [...new Set(queries.map((q) => q.trim()).filter(Boolean))];
  const out = new Map<string, { url: string; credit: string } | null>();
  const POOL = 3;
  let next = 0;
  async function drain(): Promise<void> {
    while (next < unique.length) {
      const q = unique[next++];
      const hit = await fetchCommonsPhoto(q);
      out.set(q, hit ? { url: hit.url, credit: hit.credit } : null);
    }
  }
  await Promise.all(Array.from({ length: Math.min(POOL, unique.length) }, () => drain()));
  return out;
}

export async function getProfiles(): Promise<Map<string, ProfileRow>> {
  const sb = await client();
  const { data } = await sb.from("meyagency_profiles").select("*");
  return new Map(((data ?? []) as ProfileRow[]).map((p) => [p.id, p]));
}

export async function getSeason() {
  const sb = await client();
  const { data } = await sb
    .from("meyagency_seasons")
    .select("*")
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as { id: string; name: string; starts_at: string; active: boolean } | null;
}

export async function getWorlds(): Promise<WorldView[]> {
  const sb = await client();
  const [{ data: worlds }, { data: quests }, profiles] = await Promise.all([
    sb.from("meyagency_worlds").select("*").order("created_at"),
    sb.from("meyagency_quests").select("id,world_id"),
    getProfiles(),
  ]);
  const rows = (worlds ?? []) as WorldRow[];
  const counts = new Map<string, number>();
  for (const q of (quests ?? []) as Array<{ world_id: string }>) {
    counts.set(q.world_id, (counts.get(q.world_id) ?? 0) + 1);
  }
  const commons = await resolveCommons(rows.map((w) => w.commons_query));
  return rows.map((w) => {
    const hit = w.commons_query ? commons.get(w.commons_query.trim()) ?? null : null;
    const photo = w.cover_url
      ? { url: w.cover_url, credit: w.cover_credit || "World cover" }
      : hit;
    return {
      ...w,
      owner: profiles.get(w.owner_id) as ProfileRow,
      questCount: counts.get(w.id) ?? 0,
      photo,
    };
  });
}

function poolFor(questId: string, stakes: StakeRow[]): PoolView {
  const mine = stakes.filter((s) => s.quest_id === questId && s.status === "escrowed");
  const completedPool = mine.filter((s) => s.side === "completed").reduce((a, s) => a + s.points, 0);
  const failedPool = mine.filter((s) => s.side === "failed").reduce((a, s) => a + s.points, 0);
  const poolTotal = completedPool + failedPool;
  return {
    questId,
    poolTotal,
    completedPool,
    failedPool,
    completedPct: poolTotal > 0 ? (completedPool / poolTotal) * 100 : null,
    failedPct: poolTotal > 0 ? (failedPool / poolTotal) * 100 : null,
    stakeCount: mine.length,
  };
}

export async function getQuests(): Promise<QuestView[]> {
  const sb = await client();
  const [{ data: questRows }, { data: objectiveRows }, { data: stakeRows }, { data: settlementRows }, { data: acceptanceRows }, { data: worldRows }, profiles] =
    await Promise.all([
      sb.from("meyagency_quests").select("*").order("created_at", { ascending: false }),
      sb.from("meyagency_objectives").select("*").order("sort", { ascending: true }),
      sb.from("meyagency_stakes").select("*"),
      sb.from("meyagency_settlements").select("*"),
      sb.from("meyagency_acceptances").select("id,quest_id"),
      sb.from("meyagency_worlds").select("id,name"),
      getProfiles(),
    ]);
  const quests = (questRows ?? []) as QuestRow[];
  const objectives = (objectiveRows ?? []) as ObjectiveRow[];
  const stakes = (stakeRows ?? []) as StakeRow[];
  const settlements = new Map(
    ((settlementRows ?? []) as SettlementRow[]).map((s) => [s.quest_id, s]),
  );
  const worldMap = new Map(((worldRows ?? []) as Array<{ id: string; name: string }>).map((w) => [w.id, w.name]));
  const acceptCounts = new Map<string, number>();
  for (const a of (acceptanceRows ?? []) as Array<{ quest_id: string }>) {
    acceptCounts.set(a.quest_id, (acceptCounts.get(a.quest_id) ?? 0) + 1);
  }
  const commons = await resolveCommons(quests.map((q) => q.commons_query));
  return quests.map((q) => {
    const hit = q.commons_query ? commons.get(q.commons_query.trim()) ?? null : null;
    return {
      ...q,
      worldName: worldMap.get(q.world_id) ?? "Uncharted world",
      owner: profiles.get(q.owner_id) as ProfileRow,
      objectives: objectives.filter((o) => o.quest_id === q.id),
      pool: poolFor(q.id, stakes),
      settlement: settlements.get(q.id) ?? null,
      photo: q.cover_url ? { url: q.cover_url, credit: q.cover_credit || "Quest cover" } : hit,
      acceptanceCount: acceptCounts.get(q.id) ?? 0,
    };
  });
}

export async function getQuestById(id: string): Promise<QuestView | null> {
  const all = await getQuests();
  return all.find((q) => q.id === id) ?? null;
}

/** Quest ids with any quorum-completed acceptance (settleable markets). */
export async function getCompletedQuestIds(): Promise<Set<string>> {
  const sb = await client();
  const { data } = await sb
    .from("meyagency_acceptances")
    .select("quest_id")
    .eq("status", "completed");
  return new Set(((data ?? []) as Array<{ quest_id: string }>).map((a) => a.quest_id));
}

export async function getAcceptancesForHero(heroId: string): Promise<AcceptanceView[]> {
  const sb = await client();
  const [{ data: accs }, { data: checks }, { data: atts }] = await Promise.all([
    sb.from("meyagency_acceptances").select("*").eq("hero_id", heroId).order("created_at", { ascending: false }),
    sb.from("meyagency_objective_checks").select("acceptance_id,objective_id"),
    sb.from("meyagency_attestations").select("*"),
  ]);
  if (!accs?.length) return [];
  const quests = await getQuests();
  const questMap = new Map(quests.map((q) => [q.id, q]));
  const profiles = await getProfiles();
  const checkRows = (checks ?? []) as Array<{ acceptance_id: string; objective_id: string }>;
  const attRows = (atts ?? []) as AttestationRow[];
  return ((accs ?? []) as AcceptanceRow[])
    .map((a) => {
      const mine = attRows.filter((t) => t.acceptance_id === a.id);
      return {
        ...a,
        quest: questMap.get(a.quest_id) as QuestView,
        hero: profiles.get(a.hero_id) as ProfileRow,
        checkedObjectiveIds: checkRows.filter((c) => c.acceptance_id === a.id).map((c) => c.objective_id),
        attestations: mine,
        attestKinds: mine.map((t) => t.kind),
      };
    })
    .filter((a) => Boolean(a.quest));
}

export async function getSignings(): Promise<SigningView[]> {
  const sb = await client();
  const [{ data }, profiles] = await Promise.all([
    sb.from("meyagency_signings").select("*").order("created_at", { ascending: false }),
    getProfiles(),
  ]);
  return ((data ?? []) as SigningRow[]).map((s) => ({
    ...s,
    agency: profiles.get(s.agency_id) as ProfileRow,
    hero: profiles.get(s.hero_id) as ProfileRow,
  }));
}

export async function getCrews(): Promise<CrewView[]> {
  const me = await myProfile();
  const sb = await client();
  const [{ data: crews }, { data: members }, { data: quests }, profiles] = await Promise.all([
    sb.from("meyagency_crews").select("*").order("created_at", { ascending: false }),
    sb.from("meyagency_crew_members").select("*"),
    sb.from("meyagency_quests").select("id,title"),
    getProfiles(),
  ]);
  const questMap = new Map(((quests ?? []) as Array<{ id: string; title: string }>).map((q) => [q.id, q.title]));
  const memberRows = (members ?? []) as Array<{ crew_id: string; profile_id: string }>;
  return ((crews ?? []) as CrewRow[]).map((c) => ({
    ...c,
    captain: profiles.get(c.captain_id) as ProfileRow,
    questTitle: c.quest_id ? questMap.get(c.quest_id) ?? "" : "",
    members: memberRows
      .filter((m) => m.crew_id === c.id)
      .map((m) => profiles.get(m.profile_id))
      .filter((p): p is ProfileRow => Boolean(p)),
    iJoined: me ? memberRows.some((m) => m.crew_id === c.id && m.profile_id === me.id) : false,
  }));
}

export async function getLedgerForProfile(profileId: string): Promise<LedgerRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyagency_ledger")
    .select("*")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false });
  return (data ?? []) as LedgerRow[];
}

export async function getMyBalance(): Promise<number> {
  const me = await myProfile();
  if (!me) return 0;
  const sb = await client();
  const { data } = await sb.from("meyagency_balances").select("*").eq("profile_id", me.id).maybeSingle();
  return (data?.balance as number | undefined) ?? 0;
}

/** The season board, derived in SQL from the ledger (meyagency_hero_stats). */
export async function getRankings(): Promise<RankingView[]> {
  const sb = await client();
  const [{ data: stats }, profiles] = await Promise.all([
    sb.from("meyagency_hero_stats").select("*"),
    getProfiles(),
  ]);
  return ((stats ?? []) as HeroStatsRow[])
    .map((s) => ({ hero: profiles.get(s.hero_id) as ProfileRow, stats: s }))
    .filter((r) => Boolean(r.hero))
    .sort((a, b) => b.stats.earned - a.stats.earned || b.stats.balance - a.stats.balance);
}

export async function getMyStakes(): Promise<StakeRow[]> {
  const me = await myProfile();
  if (!me) return [];
  const sb = await client();
  const { data } = await sb
    .from("meyagency_stakes")
    .select("*")
    .eq("profile_id", me.id)
    .order("created_at", { ascending: false });
  return (data ?? []) as StakeRow[];
}

/** Quest ids the signed-in hero is running (stake-excluded as accepting hero). */
export async function getMyAcceptingQuestIds(): Promise<Set<string>> {
  const me = await myProfile();
  if (!me) return new Set();
  const sb = await client();
  const { data } = await sb
    .from("meyagency_acceptances")
    .select("quest_id")
    .eq("hero_id", me.id)
    .in("status", ["active", "submitted", "completed"]);
  return new Set(((data ?? []) as Array<{ quest_id: string }>).map((a) => a.quest_id));
}

export async function getSettlements(): Promise<Array<SettlementRow & { questTitle: string }>> {
  const sb = await client();
  const [{ data }, { data: quests }] = await Promise.all([
    sb.from("meyagency_settlements").select("*").order("created_at", { ascending: false }),
    sb.from("meyagency_quests").select("id,title"),
  ]);
  const map = new Map(((quests ?? []) as Array<{ id: string; title: string }>).map((q) => [q.id, q.title]));
  return ((data ?? []) as SettlementRow[]).map((s) => ({ ...s, questTitle: map.get(s.quest_id) ?? "Quest" }));
}

export async function getPlaces(): Promise<PlaceView[]> {
  const quests = await getQuests();
  return quests
    .filter((q): q is QuestView & { lat: number; lng: number } => q.lat !== null && q.lng !== null)
    .map((q) => ({
      questId: q.id,
      title: q.title,
      place: q.place,
      lat: q.lat,
      lng: q.lng,
      status: q.status,
      rewardPoints: q.reward_points,
    }));
}

/** Acceptances on quests the caller owns (the attest queue). */
export async function getAcceptancesForOwner(ownerId: string): Promise<AcceptanceView[]> {
  const sb = await client();
  const [{ data: myQuests }, { data: accs }, { data: checks }, { data: atts }] = await Promise.all([
    sb.from("meyagency_quests").select("id").eq("owner_id", ownerId),
    sb.from("meyagency_acceptances").select("*").order("created_at", { ascending: false }),
    sb.from("meyagency_objective_checks").select("acceptance_id,objective_id"),
    sb.from("meyagency_attestations").select("*"),
  ]);
  const mine = new Set(((myQuests ?? []) as Array<{ id: string }>).map((q) => q.id));
  const rows = ((accs ?? []) as AcceptanceRow[]).filter((a) => mine.has(a.quest_id));
  if (!rows.length) return [];
  const quests = await getQuests();
  const questMap = new Map(quests.map((q) => [q.id, q]));
  const profiles = await getProfiles();
  const checkRows = (checks ?? []) as Array<{ acceptance_id: string; objective_id: string }>;
  const attRows = (atts ?? []) as AttestationRow[];
  return rows
    .map((a) => {
      const mineAtts = attRows.filter((t) => t.acceptance_id === a.id);
      return {
        ...a,
        quest: questMap.get(a.quest_id) as QuestView,
        hero: profiles.get(a.hero_id) as ProfileRow,
        checkedObjectiveIds: checkRows.filter((c) => c.acceptance_id === a.id).map((c) => c.objective_id),
        attestations: mineAtts,
        attestKinds: mineAtts.map((t) => t.kind),
      };
    })
    .filter((a) => Boolean(a.quest));
}
