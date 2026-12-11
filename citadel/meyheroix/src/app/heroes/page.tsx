import type { Metadata } from "next";
import Link from "next/link";
import HeroAvatar from "@/components/HeroAvatar";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatNumber } from "@/lib/format";
import { getHeroBadges, getLeaderboard } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Heroes — the directory",
  description: "Every Hero Card on MeyHeroix: photo, name, earned titles and a ledger-summed Impact Score.",
  alternates: { canonical: "/heroes" },
};

/** Heroes directory — the earth seat of the axial nav, with its own page. */
export default async function HeroesPage() {
  const board = await getLeaderboard();
  const badgesByHero = new Map<string, number>();
  await Promise.all(
    board.map(async (s) => {
      badgesByHero.set(s.hero.id, (await getHeroBadges(s.hero.id)).length);
    }),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
      <RealtimeRefresh tables={["meyheroix_profiles", "meyheroix_impact_ledger"]} />
      <header>
        <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
          The directory
        </p>
        <h1 className="hx-headline m-0 mt-2 text-4xl sm:text-5xl" style={{ color: "var(--mey-text)" }}>
          Every hero, one board
        </h1>
        <p className="mt-3 max-w-xl leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          A résumé of character for every hero on MeyHeroix — photo, earned titles, and an Impact
          Score summed live from the ledger. Open a card to read the deed timeline.
        </p>
      </header>

      <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Hero directory">
        {board.map((s, i) => (
          <Link
            key={s.hero.id}
            href={`/heroes/${s.hero.slug}`}
            className="hx-panel block overflow-hidden"
          >
            {s.hero.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.hero.avatar_url} alt={s.hero.display_name} className="h-44 w-full object-cover object-top" loading="lazy" />
            ) : (
              <div className="pow-halftone grid h-44 place-items-center" style={{ background: "var(--mey-bg)" }}>
                <HeroAvatar hero={s.hero} size={84} />
              </div>
            )}
            <div className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 truncate text-xl font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                  {s.hero.display_name}
                </h2>
                <span className="shrink-0 font-mono text-xs font-black" style={{ color: "var(--mey-accent2)" }}>
                  #{i + 1}
                </span>
              </div>
              <p className="m-0 truncate text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {s.hero.title_line}
              </p>
              <p className="mt-2 mb-0 flex items-baseline justify-between">
                <span>
                  <span className="pow-gold text-2xl font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>
                    {formatNumber(s.total)}
                  </span>{" "}
                  <span className="font-mono text-[0.62rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                    impact
                  </span>
                </span>
                <span className="font-mono text-[0.65rem] font-bold tracking-widest uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {badgesByHero.get(s.hero.id) ?? 0} titles · {s.deeds} deeds
                </span>
              </p>
            </div>
          </Link>
        ))}
      </section>
    </main>
  );
}
