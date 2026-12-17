import type { Metadata } from "next";
import Link from "next/link";
import { MeyEye } from "@meymatrix/ui";
import DeedCard from "@/components/DeedCard";
import HeroAvatar from "@/components/HeroAvatar";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatNumber } from "@/lib/format";
import { getChallenges, getDeeds, getLeaderboard, getMyHero } from "@/lib/server-data";
import { DEED_CATEGORIES } from "@/lib/types";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Discovery — the Netflix of inspiration",
  description: "Rails of hero journeys and Rising Heroes. Popularity was never about fame — what if it was about impact?",
  alternates: { canonical: "/" },
};

/** Discovery — the Netflix of inspiration: journey rails, Rising Heroes. */
export default async function DiscoveryPage() {
  const [challenges, board, deeds, myHero] = await Promise.all([
    getChallenges(),
    getLeaderboard(),
    getDeeds({ limit: 8 }),
    getMyHero(),
  ]);
  const rising = board.slice(0, 6);

  return (
    <main>
      <RealtimeRefresh tables={["meyheroix_deeds", "meyheroix_impact_ledger"]} />
      {/* Masthead — the deck's white halftone burst on comic red */}
      <section className="hx-ground px-4 pt-10 pb-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 sm:flex-row sm:items-center">
          <MeyEye element="burst" size={150} emblem crop className="shrink-0" />
          <div>
            <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              {SITE.tagline}
            </p>
            <h1 className="hx-headline m-0 mt-2 text-4xl leading-[0.95] sm:text-6xl" style={{ color: "var(--mey-text)" }}>
              What if popularity wasn’t about fame?
              <span className="pow-gold block">What if it was about impact?</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
              Discovery is the Netflix of inspiration — rails of hero journeys and Rising Heroes.
              No like button, no follower counts. Deeds people have done, challenges that move you
              from scrolling to doing, and an Impact Score minted only from the ledger.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/feed"
                className="rounded-full border-2 px-6 py-2.5 font-bold tracking-wide uppercase"
                style={{
                  fontFamily: "var(--mey-font-heading)",
                  background: "var(--mey-accent)",
                  color: "var(--mey-accent-ink)",
                  borderColor: "var(--mey-text)",
                  boxShadow: "4px 4px 0 rgba(20,6,9,0.9)",
                }}
              >
                Enter the Heartbeat
              </Link>
              <Link
                href="/challenges"
                className="rounded-full border-2 px-6 py-2.5 font-bold tracking-wide uppercase"
                style={{
                  fontFamily: "var(--mey-font-heading)",
                  color: "var(--mey-text)",
                  borderColor: "var(--mey-text)",
                }}
              >
                Accept a challenge
              </Link>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-6xl flex-wrap gap-2">
          <Link href="/feed" className="rounded-full border-2 px-4 py-1.5 font-mono text-xs font-bold tracking-widest uppercase" style={{ borderColor: "var(--mey-text)", color: "var(--mey-text)" }}>
            All deeds
          </Link>
          {DEED_CATEGORIES.map((c) => (
            <Link
              key={c}
              href={`/feed?cat=${encodeURIComponent(c)}`}
              className="rounded-full border-2 px-4 py-1.5 font-mono text-xs font-bold tracking-widest uppercase"
              style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
            >
              {c}
            </Link>
          ))}
        </div>
      </section>

      {/* Hero journeys rail */}
      <section className="px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-end justify-between gap-4">
            <h2 className="hx-headline m-0 text-3xl" style={{ color: "var(--mey-text)" }}>
              Hero journeys
            </h2>
            <Link href="/challenges" className="font-mono text-xs font-bold tracking-widest uppercase underline underline-offset-4" style={{ color: "var(--mey-accent2)" }}>
              All challenges
            </Link>
          </div>
          <div className="hx-rail mt-5 flex gap-4 overflow-x-auto pb-2">
            {challenges.map((c) => (
              <Link
                key={c.id}
                href={`/challenges/${c.slug}`}
                className="block w-[300px] shrink-0 overflow-hidden rounded-[18px] border-2 sm:w-[340px]"
                style={{ background: "var(--mey-surface)", color: "var(--mey-text)", borderColor: "var(--mey-line-strong)", boxShadow: "var(--mey-shadow)" }}
              >
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.photo.url} alt={c.title} className="h-36 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="pow-halftone grid h-36 place-items-center" style={{ background: "var(--mey-bg)" }}>
                    <MeyEye element="burst" size={80} emblem crop />
                  </div>
                )}
                <div className="px-4 py-3">
                  <h3 className="m-0 text-lg leading-tight font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                    {c.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>{c.blurb}</p>
                  <p className="mt-3 mb-0 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent2)" }}>
                    {c.objectives.length} objectives · up to {formatNumber(c.totalObjectivePoints + c.bonus_points)} impact
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Rising Heroes rail */}
      <section className="hx-ground-deep px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-end justify-between gap-4">
            <h2 className="hx-headline m-0 text-3xl" style={{ color: "var(--mey-text)" }}>
              Rising Heroes
            </h2>
            <Link href="/board" className="font-mono text-xs font-bold tracking-widest uppercase underline underline-offset-4" style={{ color: "var(--mey-accent2)" }}>
              Full board
            </Link>
          </div>
          <div className="hx-rail mt-5 flex gap-4 overflow-x-auto pb-2">
            {rising.map((s, i) => (
              <Link
                key={s.hero.id}
                href={`/heroes/${s.hero.slug}`}
                className="block w-[240px] shrink-0 rounded-[18px] border-2 p-4"
                style={{ background: "var(--mey-surface)", color: "var(--mey-text)", borderColor: "var(--mey-line-strong)", boxShadow: "var(--mey-shadow)" }}
              >
                <div className="flex items-center justify-between">
                  <HeroAvatar hero={s.hero} size={52} />
                  <span className="font-mono text-xs font-black tracking-widest" style={{ color: "var(--mey-accent2)" }}>
                    #{i + 1}
                  </span>
                </div>
                <h3 className="mt-3 mb-0 truncate text-lg font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                  {s.hero.display_name}
                </h3>
                <p className="m-0 truncate text-xs" style={{ color: "var(--mey-text-muted)" }}>{s.hero.title_line}</p>
                <p className="mt-3 mb-0">
                  <span className="pow-gold text-3xl font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>
                    {formatNumber(s.total)}
                  </span>{" "}
                  <span className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                    impact
                  </span>
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Fresh from the Heartbeat */}
      <section className="px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-end justify-between gap-4">
            <h2 className="hx-headline m-0 text-3xl" style={{ color: "var(--mey-text)" }}>
              Fresh deeds
            </h2>
            <Link href="/feed" className="font-mono text-xs font-bold tracking-widest uppercase underline underline-offset-4" style={{ color: "var(--mey-accent2)" }}>
              Open Heartbeat
            </Link>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {deeds.slice(0, 6).map((d) => (
              <DeedCard key={d.id} deed={d} myHeroId={myHero?.id ?? null} showStory={false} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
