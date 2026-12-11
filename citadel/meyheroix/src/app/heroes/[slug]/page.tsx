import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MeyEye, MeyTag } from "@meymatrix/ui";
import DeedCard from "@/components/DeedCard";
import HeroAvatar from "@/components/HeroAvatar";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatDateShort, formatNumber } from "@/lib/format";
import { kindLabel } from "@/lib/impact";
import {
  getDeeds,
  getHeroBadges,
  getHeroBySlug,
  getHeroScore,
  getLedgerForHero,
  getMyHero,
} from "@/lib/server-data";
import type { LedgerKind } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hero = await getHeroBySlug(slug);
  if (!hero) return { title: "Hero not found" };
  return {
    title: `${hero.display_name} — Hero Card`,
    description: `${hero.display_name}: ${hero.title_line}. Impact Score summed live from the MeyHeroix ledger.`,
    alternates: { canonical: `/heroes/${hero.slug}` },
  };
}

/** The Hero Card — a résumé of character. Score comes from the ledger only. */
export default async function HeroCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hero = await getHeroBySlug(slug);
  if (!hero) notFound();
  const [score, badges, deeds, ledger, myHero] = await Promise.all([
    getHeroScore(hero),
    getHeroBadges(hero.id),
    getDeeds({ heroId: hero.id }),
    getLedgerForHero(hero.id),
    getMyHero(),
  ]);
  const kinds: LedgerKind[] = [
    "deed_verified",
    "objective_completed",
    "challenge_completed",
    "support_received",
    "inspired_received",
  ];
  const maxKind = Math.max(1, ...kinds.map((k) => score.byKind[k]));

  return (
    <main className="mx-auto max-w-4xl px-4 pt-8 pb-16 sm:px-6">
      <RealtimeRefresh tables={["meyheroix_deeds", "meyheroix_impact_ledger"]} />
      <section className="hx-ground overflow-hidden rounded-[22px] border-2 px-6 py-8" style={{ borderColor: "var(--mey-text)", boxShadow: "var(--mey-shadow)" }}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <HeroAvatar hero={hero} size={128} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              Hero Card · {hero.location}
            </p>
            <h1 className="hx-headline m-0 mt-1 text-4xl sm:text-5xl" style={{ color: "var(--mey-text)" }}>
              {hero.display_name}
            </h1>
            <p className="mt-1 text-lg" style={{ color: "var(--mey-text-muted)" }}>{hero.title_line}</p>
            <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
              <div>
                <p className="pow-gold m-0 text-6xl leading-none font-black sm:text-7xl" style={{ fontFamily: "var(--mey-font-heading)" }}>
                  {formatNumber(score.total)}
                </p>
                <p className="mt-1 mb-0 font-mono text-[0.68rem] font-bold tracking-[0.2em] uppercase" style={{ color: "var(--mey-text)" }}>
                  Verified Impact Score
                </p>
              </div>
              <p className="m-0 pb-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {formatNumber(score.deeds)} deeds · {formatNumber(score.challengesCompleted)} challenges complete
                <span className="block font-mono text-[0.65rem] tracking-widest uppercase">
                  summed from {formatNumber(ledger.length)} ledger rows
                </span>
              </p>
            </div>
          </div>
          <MeyEye element="burst" size={84} emblem crop className="hidden shrink-0 lg:block" />
        </div>
      </section>

      {badges.length > 0 && (
        <section aria-label="Badges" className="mt-6 flex flex-wrap gap-2">
          {badges.map((b) => (
            <MeyTag key={b.id} title={b.blurb}>
              {b.name}
            </MeyTag>
          ))}
        </section>
      )}

      <section className="hx-panel mt-6 p-5">
        <h2 className="hx-headline m-0 text-2xl">Where the impact comes from</h2>
        <ul className="mt-4 flex flex-col gap-3 p-0">
          {kinds.map((k) => (
            <li key={k} className="flex items-center gap-3">
              <span className="w-44 shrink-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                {kindLabel(k)}
              </span>
              <span className="h-4 flex-1 overflow-hidden rounded-full border-2" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }}>
                <span className="block h-full" style={{ width: `${Math.round((score.byKind[k] / maxKind) * 100)}%`, background: "var(--mey-accent)" }} />
              </span>
              <span className="w-16 text-right font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>
                {formatNumber(score.byKind[k])}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 mb-0 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          {hero.persona}
        </p>
        <p className="mt-3 mb-0 font-mono text-[0.68rem] tracking-widest uppercase" style={{ color: "var(--mey-text-muted)" }}>
          Hero since {formatDateShort(hero.joined_at)}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="hx-headline m-0 text-3xl" style={{ color: "var(--mey-text)" }}>
          Deed timeline
        </h2>
        <div className="mt-5 flex flex-col gap-6">
          {deeds.map((d) => (
            <DeedCard key={d.id} deed={d} myHeroId={myHero?.id ?? null} />
          ))}
          {deeds.length === 0 && (
            <p className="hx-panel p-6 text-center" style={{ color: "var(--mey-text-muted)" }}>
              No deeds logged yet.
            </p>
          )}
        </div>
      </section>

      <p className="mt-10 text-center font-mono text-xs tracking-widest uppercase" style={{ color: "var(--mey-text-muted)" }}>
        <Link href="/board" className="underline underline-offset-4" style={{ color: "var(--mey-accent2)" }}>
          See the Impact Board
        </Link>{" "}
        · popularity was never about fame
      </p>
    </main>
  );
}
