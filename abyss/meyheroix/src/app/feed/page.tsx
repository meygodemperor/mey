import type { Metadata } from "next";
import Link from "next/link";
import DeedCard from "@/components/DeedCard";
import LogDeedForm from "@/components/LogDeedForm";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { getDeeds, getMyHero } from "@/lib/server-data";
import { DEED_CATEGORIES } from "@/lib/types";

export const metadata: Metadata = {
  title: "Heartbeat feed",
  description: "Deeds people have done — Support and Inspired only. No likes, no follower counts. Impact, streamed live.",
  alternates: { canonical: "/feed" },
};

/** The Heartbeat — deeds as lived, streamed over Realtime. */
export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const category = DEED_CATEGORIES.includes(cat as (typeof DEED_CATEGORIES)[number]) ? cat : undefined;
  const [deeds, myHero] = await Promise.all([
    getDeeds({ category, limit: 30 }),
    getMyHero(),
  ]);

  const pill = (label: string, href: string, active: boolean) => (
    <Link
      key={label + href}
      href={href}
      aria-current={active ? "page" : undefined}
      className="rounded-full border-2 px-4 py-1.5 font-mono text-xs font-bold tracking-widest uppercase"
      style={
        active
          ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderColor: "var(--mey-text)" }
          : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text)", background: "var(--mey-surface)" }
      }
    >
      {label}
    </Link>
  );

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-16 sm:px-6">
      <RealtimeRefresh tables={["meyheroix_deeds", "meyheroix_deed_reactions"]} />
      <header>
        <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
          The Heartbeat
        </p>
        <h1 className="hx-headline m-0 mt-2 text-4xl sm:text-5xl" style={{ color: "var(--mey-text)" }}>
          Deeds, not posts
        </h1>
        <p className="mt-3 max-w-xl leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          Support a hero and mint them a little impact. Mark yourself Inspired and carry the spark
          into a challenge. That is the whole applause system — by design.
        </p>
      </header>

      <nav aria-label="Deed categories" className="mt-6 flex flex-wrap gap-2">
        {pill("All deeds", "/feed", !category)}
        {DEED_CATEGORIES.map((c) => pill(c, `/feed?cat=${encodeURIComponent(c)}`, category === c))}
      </nav>

      {myHero && (
        <div className="mt-8">
          <LogDeedForm />
        </div>
      )}

      <section className="mt-8 flex flex-col gap-6" aria-label="Deed feed">
        {deeds.map((d) => (
          <DeedCard key={d.id} deed={d} myHeroId={myHero?.id ?? null} />
        ))}
        {deeds.length === 0 && (
          <p className="hx-panel p-6 text-center" style={{ color: "var(--mey-text-muted)" }}>
            No deeds here yet — be the first hero to log one.
          </p>
        )}
      </section>
    </main>
  );
}
