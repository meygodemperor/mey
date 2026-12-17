import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import { PoolBar, StatusChip } from "@/components/QuestBits";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatPts } from "@/lib/format";
import { SITE } from "@/lib/site";
import { myProfile } from "@/lib/session";
import { getMyBalance, getQuests, getRankings, getSeason } from "@/lib/server-data";

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function HomePage() {
  const [quests, rankings, me, balance, season] = await Promise.all([
    getQuests(),
    getRankings(),
    myProfile(),
    getMyBalance(),
    getSeason(),
  ]);
  const live = quests.filter((q) => q.status === "open" || q.status === "in_play");
  const poolTotal = live.reduce((a, q) => a + q.pool.poolTotal, 0);
  const settled = quests.filter((q) => q.settlement).length;

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyagency_quests", "meyagency_stakes", "meyagency_acceptances"]} />
      <SeatTabs />

      <div className="mt-8">
        <MeyPageHeader
          align="left"
          kicker="☀ Sun seat — Agency HQ"
          title={
            <>
              Build the quest. <span className="arcade-gradient">Take the stake.</span>
            </>
          }
          description={
            <p>
              MeyAgency is the fire enterprise (Layer: Play) — the gamification agency. Founders build{" "}
              <strong>quest worlds</strong>; heroes sign and run quests against objectives; everyone stakes{" "}
              <strong>in-app points</strong> on whether a quest lands. Points live only inside MeyAgency — no
              crypto, no cash value, no blockchain. The ledger is the whole truth, in the open.
            </p>
          }
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {me ? (
          <>
            <span
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-sm font-bold"
              style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line-strong)", color: "var(--mey-text)" }}
            >
              {me.display_name} · balance {formatPts(balance)}
            </span>
            <MeyButton href="/quests" size="sm">Run a quest</MeyButton>
            <MeyButton href="/market" variant="outline" size="sm">Open the market</MeyButton>
          </>
        ) : (
          <>
            <MeyButton href="/login" size="sm">Take a demo seat</MeyButton>
            <MeyButton href="/market" variant="outline" size="sm">See the odds</MeyButton>
          </>
        )}
      </div>

      <dl
        className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4"
        aria-label="Agency numbers"
      >
        {[
          { k: "Live quests", v: String(live.length) },
          { k: "Escrowed in market", v: formatPts(poolTotal) },
          { k: "Settlements final", v: String(settled) },
          { k: season?.name ?? "Season", v: season?.active ? "Running" : "—" },
        ].map((s) => (
          <div
            key={s.k}
            className="rounded p-4"
            style={{ background: "var(--mey-surface)", border: "1px solid var(--mey-line)" }}
          >
            <dt className="font-mono text-[0.62rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              {s.k}
            </dt>
            <dd className="mt-1 text-2xl font-bold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              {s.v}
            </dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
        Today&apos;s quests
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {live.slice(0, 6).map((q) => (
          <MeyCard key={q.id} interactive>
            <div className="grid gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip status={q.status} />
                <span className="font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                  {q.worldName} · {q.place}
                </span>
              </div>
              <h3 className="m-0 text-xl" style={{ color: "var(--mey-text)" }}>
                <Link href="/quests" className="hover:underline">{q.title}</Link>
              </h3>
              <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
                {q.owner.display_name} · reward {formatPts(q.reward_points)} on completion · {q.objectives.length} objectives
              </p>
              <PoolBar pool={q.pool} />
            </div>
          </MeyCard>
        ))}
        {!live.length && (
          <p style={{ color: "var(--mey-text-muted)" }}>No live quests right now — the worlds are quiet.</p>
        )}
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <MeyCard>
          <h3 className="m-0 mb-3" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            All-time board (derived from the ledger)
          </h3>
          <p className="mt-0 mb-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Minted quest rewards and market winnings, separately — no season window is enforced yet.
          </p>
          <ol className="grid gap-2">
            {rankings.slice(0, 5).map((r, i) => (
              <li key={r.hero.id} className="flex flex-wrap items-baseline justify-between gap-3 text-sm">
                <span style={{ color: "var(--mey-text)" }}>
                  <strong className="font-mono">{i + 1}.</strong> {r.hero.display_name}{" "}
                  <span style={{ color: "var(--mey-text-muted)" }}>{r.hero.handle}</span>
                </span>
                <span className="font-mono" style={{ color: "var(--mey-text-muted)" }}>
                  <strong style={{ color: "var(--mey-accent2)" }}>{formatPts(r.stats.minted)}</strong> minted ·{" "}
                  <strong style={{ color: "var(--mey-accent2)" }}>{formatPts(r.stats.won)}</strong> won
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm">
            <Link href="/ledger" className="underline underline-offset-4">Full ledger + board →</Link>
          </p>
        </MeyCard>
        <MeyCard>
          <h3 className="m-0 mb-3" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            How a quest pays
          </h3>
          <ol className="grid gap-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
            <li><strong style={{ color: "var(--mey-text)" }}>1. Build.</strong> A founder publishes a world + quest with objectives.</li>
            <li><strong style={{ color: "var(--mey-text)" }}>2. Run it.</strong> A signed hero accepts, ticks objectives (offline-first), submits proof.</li>
            <li><strong style={{ color: "var(--mey-text)" }}>3. Prove it.</strong> Owner attest + participant confirm = quorum 2. No proof, no payout.</li>
            <li><strong style={{ color: "var(--mey-text)" }}>4. Settle.</strong> Stakes escrow from the ledger pay out pro-rata — once, forever. Replays pay zero.</li>
          </ol>
        </MeyCard>
      </div>
    </section>
  );
}
