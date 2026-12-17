import type { Metadata } from "next";
import Link from "next/link";
import { MeyEye } from "@meymatrix/ui";
import { formatNumber } from "@/lib/format";
import { getChallenges, getMyHero } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Challenges — action over scrolling",
  description: "Accept a challenge, bank its objectives, mint impact. The Coastal Guardian and more hero journeys.",
  alternates: { canonical: "/challenges" },
};

/** Challenges — the engine that moves people from scrolling to doing. */
export default async function ChallengesPage() {
  const [challenges, myHero] = await Promise.all([getChallenges(), getMyHero()]);

  return (
    <main className="hx-ground px-4 pt-8 pb-16 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header>
          <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            Action over scrolling
          </p>
          <h1 className="hx-headline m-0 mt-2 text-4xl sm:text-5xl" style={{ color: "var(--mey-text)" }}>
            Pick a challenge. Become the deed.
          </h1>
          <p className="mt-3 max-w-2xl leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
            Accept a mission, tick its objectives off in the real world, and watch impact mint into
            your score. Finish every objective and the bonus bursts onto your Hero Card.
          </p>
        </header>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {challenges.map((c) => {
            const mine = c.myProgress;
            return (
              <Link
                key={c.id}
                href={`/challenges/${c.slug}`}
                className="block overflow-hidden rounded-[18px] border-2"
                style={{ background: "var(--mey-surface)", color: "var(--mey-text)", borderColor: "var(--mey-line-strong)", boxShadow: "var(--mey-shadow)" }}
              >
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.photo.url} alt={c.title} className="h-44 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="pow-halftone grid h-44 place-items-center" style={{ background: "var(--mey-bg)" }}>
                    <MeyEye element="burst" size={90} emblem crop />
                  </div>
                )}
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border-2 px-2.5 py-0.5 font-mono text-[0.62rem] font-black tracking-[0.16em] uppercase" style={{ borderColor: "var(--mey-accent)", color: "var(--mey-accent2)" }}>
                      {c.difficulty}
                    </span>
                    <span className="font-mono text-[0.65rem] font-bold tracking-widest uppercase" style={{ color: "var(--mey-text-muted)" }}>
                      {c.acceptedCount} heroes in
                    </span>
                  </div>
                  <h2 className="mt-3 mb-0 text-2xl leading-tight font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                    {c.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
                    {c.blurb}
                  </p>
                  <p className="mt-4 mb-0 flex items-center justify-between">
                    <span className="font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                      {c.objectives.length} objectives · {c.completedCount} completed
                    </span>
                    <span className="pow-gold text-xl font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>
                      {formatNumber(c.totalObjectivePoints + c.bonus_points)} impact
                    </span>
                  </p>
                  {myHero && mine && (
                    <p className="mt-3 mb-0 inline-block rounded-full px-3 py-1 font-mono text-[0.65rem] font-black tracking-[0.16em] uppercase" style={{ background: "var(--mey-accent)", color: "var(--mey-accent-ink)" }}>
                      {mine.status === "completed" ? "Completed — BOOM" : "Accepted — continue"}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
