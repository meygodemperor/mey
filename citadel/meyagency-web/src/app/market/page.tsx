import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { StakePanel } from "@/components/StakePanel";
import { StatusChip } from "@/components/QuestBits";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatDateShort, formatPts } from "@/lib/format";
import { myProfile } from "@/lib/session";
import { getAcceptancesForHero, getMyBalance, getMyStakes, getQuests, getSettlements } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Market — stake on the outcome",
  description:
    "Prediction market on quest outcomes. Stakes escrow from the in-app points ledger; winners split the pool pro-rata at settlement — once, replay-proof.",
  alternates: { canonical: "/market" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function MarketPage() {
  const me = await myProfile();
  const [quests, balance, myStakes, settlements, myAcceptances] = await Promise.all([
    getQuests(),
    getMyBalance(),
    getMyStakes(),
    getSettlements(),
    me ? getAcceptancesForHero(me.id) : Promise.resolve([]),
  ]);
  const stakeByQuest = new Map(myStakes.map((s) => [s.quest_id, s]));
  const completedQuestIds = new Set(
    quests
      .filter((q) => myAcceptances.some((a) => a.quest_id === q.id && a.status === "completed"))
      .map((q) => q.id),
  );
  // Quorum-completed quests (any hero) are settleable too.
  for (const q of quests) {
    if (q.status === "completed" && !q.settlement) completedQuestIds.add(q.id);
  }
  const openQuests = quests.filter((q) => q.status === "open" || q.status === "in_play");

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyagency_quests", "meyagency_stakes", "meyagency_settlements"]} />
      <MeyPageHeader
        align="left"
        kicker="☁ Sky seat — Market"
        title="Call it before it lands"
        description={
          <p>
            Every live quest carries a market: stake <strong>in-app points</strong> on ✓ lands or ✗ flops. Odds are
            derived live from the escrowed pool. At settlement — quorum proof, or the owner declaring failure —
            winners split the whole pool pro-rata in one atomic transaction. A second settle pays <strong>zero</strong>:
            the settlement row is the lock. No real money, no crypto — points only.
          </p>
        }
      />

      {me && (
        <p
          className="mt-6 inline-flex rounded-full px-4 py-2 font-mono text-sm font-bold"
          style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line-strong)", color: "var(--mey-text)" }}
        >
          Your balance {formatPts(balance)} · {myStakes.length} stake(s) placed
        </p>
      )}

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {openQuests.map((q) => (
          <MeyCard key={q.id}>
            <div className="grid gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip status={q.status} />
                <span className="font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                  {q.worldName} · reward {formatPts(q.reward_points)}
                </span>
              </div>
              <h2 className="m-0 text-xl" style={{ color: "var(--mey-text)" }}>{q.title}</h2>
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{q.brief}</p>
              <StakePanel
                questId={q.id}
                questTitle={q.title}
                pool={q.pool}
                signedIn={Boolean(me)}
                balance={balance}
                myStake={stakeByQuest.get(q.id) ?? null}
                isOpen
                isOwner={Boolean(me && q.owner_id === me.id)}
                hasCompletedAcceptance={completedQuestIds.has(q.id)}
                settledOutcome={null}
              />
            </div>
          </MeyCard>
        ))}
        {!openQuests.length && (
          <p style={{ color: "var(--mey-text-muted)" }}>No live markets — build a quest in Worlds to open one.</p>
        )}
      </div>

      <h2 className="mt-12 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
        Settlement tape (final, replay-proof)
      </h2>
      {settlements.length ? (
        <MeyCard>
          <ul className="grid gap-2">
            {settlements.map((s) => (
              <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span style={{ color: "var(--mey-text)" }}>
                  <strong>{s.questTitle}</strong>{" "}
                  <span style={{ color: s.outcome === "completed" ? "var(--mey-accent)" : "var(--mey-danger)" }}>
                    {s.outcome}
                  </span>
                </span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  pool {formatPts(s.pool_total)} · winners&apos; {formatPts(s.winners_pool)} → paid{" "}
                  {formatPts(s.payout_total)} · {formatDateShort(s.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </MeyCard>
      ) : (
        <p style={{ color: "var(--mey-text-muted)" }}>No settlements yet this season.</p>
      )}

      <p className="mt-8 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Your full points statement lives in the{" "}
        <Link href="/ledger" className="underline underline-offset-4">Ledger seat</Link>.
      </p>
    </section>
  );
}
