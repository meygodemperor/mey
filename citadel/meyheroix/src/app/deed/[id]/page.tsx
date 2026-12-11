import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MeyEye } from "@meymatrix/ui";
import DeedCard from "@/components/DeedCard";
import HeroAvatar from "@/components/HeroAvatar";
import { formatDateShort, formatNumber } from "@/lib/format";
import { getDeedById, getMyHero } from "@/lib/server-data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const deed = await getDeedById(id);
  if (!deed) return { title: "Deed not found" };
  return {
    title: deed.title,
    description: deed.story.slice(0, 160),
    alternates: { canonical: `/deed/${deed.id}` },
  };
}

export default async function DeedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [deed, myHero] = await Promise.all([getDeedById(id), getMyHero()]);
  if (!deed) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-16 sm:px-6">
      <Link href="/feed" className="font-mono text-xs font-bold tracking-widest uppercase underline underline-offset-4" style={{ color: "var(--mey-accent2)" }}>
        ← Back to the Heartbeat
      </Link>

      <div className="mt-5">
        <DeedCard deed={deed} myHeroId={myHero?.id ?? null} />
      </div>

      <section className="hx-panel mt-6 p-5">
        <h2 className="hx-headline m-0 text-2xl">The story</h2>
        <p className="mt-3 leading-relaxed whitespace-pre-wrap" style={{ color: "var(--mey-text-muted)" }}>
          {deed.story}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Impact minted</dt>
            <dd className="m-0 mt-1 text-2xl font-black" style={{ fontFamily: "var(--mey-font-heading)", color: "var(--mey-accent2)" }}>
              +{formatNumber(deed.impact_points)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Support</dt>
            <dd className="m-0 mt-1 text-2xl font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>{formatNumber(deed.supports)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Inspired</dt>
            <dd className="m-0 mt-1 text-2xl font-black" style={{ fontFamily: "var(--mey-font-heading)" }}>{formatNumber(deed.inspired)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Logged</dt>
            <dd className="m-0 mt-1 text-lg font-bold" style={{ fontFamily: "var(--mey-font-heading)" }}>{formatDateShort(deed.created_at)}</dd>
          </div>
        </dl>
      </section>

      <section className="hx-panel mt-6 flex items-center gap-4 p-5">
        <HeroAvatar hero={deed.hero} size={64} />
        <div>
          <p className="m-0 font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Done by
          </p>
          <Link href={`/heroes/${deed.hero.slug}`} className="text-xl font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
            {deed.hero.display_name}
          </Link>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {deed.hero.title_line} · {deed.hero.location}
          </p>
        </div>
        <span className="ml-auto hidden sm:block">
          <MeyEye element="burst" size={54} emblem crop />
        </span>
      </section>
    </main>
  );
}
