import type { Metadata } from "next";
import Link from "next/link";
import HeroAvatar from "@/components/HeroAvatar";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatNumber } from "@/lib/format";
import { getLeaderboard } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Impact Board",
  description: "The MeyHeroix leaderboard — every score summed live from the append-only impact ledger.",
  alternates: { canonical: "/board" },
};

/** Leaderboard derived entirely from the ledger (server-summed). */
export default async function BoardPage() {
  const board = await getLeaderboard();
  const [top, ...rest] = board;

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-16 sm:px-6">
      <RealtimeRefresh tables={["meyheroix_impact_ledger"]} />
      <header>
        <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
          The Impact Board
        </p>
        <h1 className="hx-headline m-0 mt-2 text-4xl sm:text-5xl" style={{ color: "var(--mey-text)" }}>
          Ranked by deeds
        </h1>
        <p className="mt-3 max-w-xl leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          No follower counts, no fame multipliers. Every point below is a ledger row — a verified
          deed, a banked objective, a completed challenge, or support received (weighted less).
        </p>
      </header>

      {top && (
        <Link
          href={`/heroes/${top.hero.slug}`}
          className="hx-ground mt-8 block rounded-[22px] border-2 p-6"
          style={{ borderColor: "var(--mey-text)", boxShadow: "8px 8px 0 rgba(245,163,0,0.9), var(--mey-shadow)" }}
        >
          <div className="flex items-center gap-4">
            <HeroAvatar hero={top.hero} size={72} />
            <div className="min-w-0 flex-1">
              <p className="m-0 font-mono text-[0.68rem] font-black tracking-[0.2em] uppercase" style={{ color: "var(--mey-accent2)" }}>
                #1 · Impact leader
              </p>
              <h2 className="hx-headline m-0 mt-1 truncate text-3xl" style={{ color: "var(--mey-text)" }}>
                {top.hero.display_name}
              </h2>
              <p className="m-0 truncate text-sm" style={{ color: "var(--mey-text-muted)" }}>{top.hero.title_line}</p>
            </div>
            <p className="m-0 text-right">
              <span className="pow-gold block text-5xl leading-none font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>
                {formatNumber(top.total)}
              </span>
              <span className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text)" }}>
                impact
              </span>
            </p>
          </div>
        </Link>
      )}

      <ol className="mt-6 flex flex-col gap-3 p-0">
        {rest.map((s, i) => (
          <li key={s.hero.id}>
            <Link
              href={`/heroes/${s.hero.slug}`}
              className="hx-panel flex items-center gap-4 px-4 py-3"
            >
              <span className="w-8 shrink-0 text-center font-mono text-sm font-black" style={{ color: "var(--mey-accent2)" }}>
                #{i + 2}
              </span>
              <HeroAvatar hero={s.hero} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                  {s.hero.display_name}
                </span>
                <span className="block truncate text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {s.hero.title_line} · {s.deeds} deeds · {s.challengesCompleted} challenges
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-2xl leading-none font-black" style={{ fontFamily: "var(--mey-font-heading)", color: "var(--mey-accent2)" }}>
                  {formatNumber(s.total)}
                </span>
                <span className="font-mono text-[0.6rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  impact
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
