import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatDateShort, formatPts } from "@/lib/format";
import { myProfile } from "@/lib/session";
import { getLedgerForProfile, getMyStakes, getQuests, getRankings, getSeason } from "@/lib/server-data";
import type { LedgerKind } from "@/lib/types";

export const metadata: Metadata = {
  title: "Ledger — my points statement",
  description:
    "Your MeyAgency points statement: every grant, escrow, payout and mint, append-only. Points are in-app only.",
  alternates: { canonical: "/ledger" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

const KIND_LABEL: Record<LedgerKind, string> = {
  grant: "Faucet grant",
  stake: "Escrow stake",
  payout: "Market payout",
  refund: "Refund",
  mint: "Quest reward mint",
  adjust: "Adjustment",
};

export default async function LedgerPage() {
  const me = await myProfile();
  if (!me) {
    return (
      <section className={SECTION}>
        <p style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=%2Fledger" className="underline underline-offset-4">Log in</Link> to see your
          statement.
        </p>
      </section>
    );
  }
  const [ledger, rankings, myStakes, quests, season] = await Promise.all([
    getLedgerForProfile(me.id),
    getRankings(),
    getMyStakes(),
    getQuests(),
    getSeason(),
  ]);
  const myStats = rankings.find((r) => r.hero.id === me.id)?.stats;
  const balance = ledger.reduce((a, l) => a + l.points, 0);
  const questTitle = new Map(quests.map((q) => [q.id, q.title]));

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyagency_ledger", "meyagency_stakes"]} />
      <MeyPageHeader
        align="left"
        kicker="🕳 Abyss seat — Ledger"
        title="My points statement"
        description={
          <p>
            Every point you ever held, in order — grants, escrows, payouts, mints. The ledger is append-only: rows
            are never edited, so your balance is just their sum. Points are <strong>in-app only</strong> — no crypto,
            no cash value, nothing leaves MeyAgency.
          </p>
        }
      />

      <div className="mt-8 grid gap-3 md:grid-cols-4" aria-label="Statement summary">
        {[
          { k: "Balance (derived)", v: formatPts(balance) },
          { k: "Earned (mints + payouts)", v: myStats ? formatPts(myStats.earned) : "—" },
          { k: "Staked all season", v: myStats ? formatPts(myStats.staked) : "—" },
          { k: season?.name ?? "Season", v: myStats ? `${myStats.quests_done} done · ${myStats.stakes_won} won` : "—" },
        ].map((s) => (
          <div key={s.k} className="rounded p-4" style={{ background: "var(--mey-surface)", border: "1px solid var(--mey-line)" }}>
            <p className="m-0 font-mono text-[0.62rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              {s.k}
            </p>
            <p className="mt-1 text-xl font-bold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              {s.v}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <MeyCard>
          <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Statement — {me.display_name} ({me.handle})
          </h2>
          {ledger.length ? (
            <ol className="grid gap-0">
              {ledger.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b py-2.5 text-sm last:border-b-0"
                  style={{ borderColor: "var(--mey-line)" }}
                >
                  <span style={{ color: "var(--mey-text)" }}>
                    <MeyTag>{KIND_LABEL[l.kind]}</MeyTag>{" "}
                    <span style={{ color: "var(--mey-text-muted)" }}>
                      {l.note}
                      {l.quest_id ? ` · ${questTitle.get(l.quest_id) ?? ""}` : ""}
                    </span>
                  </span>
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      {formatDateShort(l.created_at)}
                    </span>
                    <strong
                      className="font-mono"
                      style={{ color: l.points >= 0 ? "var(--mey-accent2)" : "var(--mey-danger)" }}
                    >
                      {l.points >= 0 ? "+" : "−"}
                      {formatPts(Math.abs(l.points))}
                    </strong>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p style={{ color: "var(--mey-text-muted)" }}>No ledger rows yet.</p>
          )}
        </MeyCard>

        <div className="grid gap-5">
          <MeyCard>
            <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              All-time leaderboard
            </h2>
            <p className="mt-0 mb-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Derived live from the ledger — minted quest rewards and market winnings shown separately.
              No season window is enforced yet, so this board is all-time, not per-season. Never stored,
              never editable.
            </p>
            <ol className="grid gap-2">
              {rankings.map((r, i) => (
                <li key={r.hero.id} className="flex flex-wrap items-baseline justify-between gap-3 text-sm">
                  <span style={{ color: r.hero.id === me.id ? "var(--mey-accent2)" : "var(--mey-text)" }}>
                    <strong className="font-mono">{i + 1}.</strong> {r.hero.display_name}
                    {r.hero.id === me.id ? " (you)" : ""}
                  </span>
                  <span className="font-mono" style={{ color: "var(--mey-text-muted)" }}>
                    <strong style={{ color: "var(--mey-accent2)" }}>{formatPts(r.stats.minted)}</strong> minted ·{" "}
                    <strong style={{ color: "var(--mey-accent2)" }}>{formatPts(r.stats.won)}</strong> won · bal{" "}
                    {formatPts(r.stats.balance)}
                  </span>
                </li>
              ))}
            </ol>
          </MeyCard>

          <MeyCard>
            <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              My stakes
            </h2>
            {myStakes.length ? (
              <ul className="grid gap-2 text-sm">
                {myStakes.map((s) => (
                  <li key={s.id} className="flex items-baseline justify-between gap-2">
                    <span style={{ color: "var(--mey-text)" }}>
                      {questTitle.get(s.quest_id) ?? "Quest"} —{" "}
                      <strong style={{ color: s.side === "completed" ? "var(--mey-accent)" : "var(--mey-danger)" }}>
                        {s.side}
                      </strong>
                    </span>
                    <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      {formatPts(s.points)} · {s.status}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                No stakes yet — the{" "}
                <Link href="/market" className="underline underline-offset-4">Market seat</Link> is open.
              </p>
            )}
          </MeyCard>
        </div>
      </div>
    </section>
  );
}
