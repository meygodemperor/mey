import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MeyEye } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import HeroAvatar from "@/components/HeroAvatar";
import ObjectivesClient from "@/components/ObjectivesClient";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatNumber } from "@/lib/format";
import { getChallengeBySlug, getMyHero } from "@/lib/server-data";
import type { HeroRow } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getChallengeBySlug(slug);
  if (!c) return { title: "Challenge not found" };
  return {
    title: c.title,
    description: c.blurb.slice(0, 160),
    alternates: { canonical: `/challenges/${c.slug}` },
  };
}

/** Challenge detail — photo top, black sheet, red accept button (deck). */
export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [challenge, myHero] = await Promise.all([getChallengeBySlug(slug), getMyHero()]);
  if (!challenge) notFound();

  // Heroes on this journey right now (live via Realtime refresh).
  const sb = await createServerSupabaseClient();
  const { data: progress } = await sb
    .from("meyheroix_challenge_progress")
    .select("hero_id,status")
    .eq("challenge_id", challenge.id)
    .order("accepted_at", { ascending: false })
    .limit(24);
  const heroIds = [...new Set(((progress ?? []) as Array<{ hero_id: string }>).map((p) => p.hero_id))];
  const { data: heroes } = heroIds.length
    ? await sb.from("meyheroix_profiles").select("*").in("id", heroIds)
    : { data: [] as HeroRow[] };
  const heroMap = new Map(((heroes ?? []) as HeroRow[]).map((h) => [h.id, h]));
  const participants = ((progress ?? []) as Array<{ hero_id: string; status: string }>)
    .map((p) => ({ hero: heroMap.get(p.hero_id), status: p.status }))
    .filter((p): p is { hero: HeroRow; status: string } => Boolean(p.hero));

  return (
    <main className="mx-auto max-w-4xl px-4 pt-8 pb-16 sm:px-6">
      <RealtimeRefresh
        tables={["meyheroix_challenge_progress", "meyheroix_objective_progress"]}
        filter={`hero_id=eq.${myHero?.id ?? "00000000-0000-0000-0000-000000000000"}`}
      />
      <Link href="/challenges" className="font-mono text-xs font-bold tracking-widest uppercase underline underline-offset-4" style={{ color: "var(--mey-accent2)" }}>
        ← All challenges
      </Link>

      <article className="mt-5 overflow-hidden rounded-[22px] border-2" style={{ background: "var(--mey-surface)", color: "var(--mey-text)", borderColor: "var(--mey-line-strong)", boxShadow: "var(--mey-shadow)" }}>
        {challenge.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={challenge.photo.url} alt={challenge.title} className="h-64 w-full object-cover sm:h-80" />
        ) : (
          <div className="pow-halftone grid h-64 place-items-center" style={{ background: "var(--mey-bg)" }}>
            <MeyEye element="burst" size={140} emblem crop />
          </div>
        )}
        <div className="px-5 py-6 sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border-2 px-3 py-1 font-mono text-[0.65rem] font-black tracking-[0.16em] uppercase" style={{ borderColor: "var(--mey-accent)", color: "var(--mey-accent2)" }}>
              {challenge.category} · {challenge.difficulty}
            </span>
            <span className="rounded-full px-3 py-1 font-mono text-[0.65rem] font-black tracking-[0.16em] uppercase" style={{ background: "var(--mey-accent)", color: "var(--mey-accent-ink)" }}>
              Bonus +{formatNumber(challenge.bonus_points)} impact
            </span>
            <span className="font-mono text-[0.65rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              {challenge.acceptedCount} accepted · {challenge.completedCount} completed
            </span>
          </div>
          <h1 className="hx-headline m-0 mt-4 text-4xl sm:text-5xl">{challenge.title}</h1>
          <p className="mt-3 max-w-2xl leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
            {challenge.blurb}
          </p>
          {challenge.photo?.credit && (
            <p className="mt-2 font-mono text-[0.62rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
              {challenge.photo.credit}
            </p>
          )}

          <h2 className="hx-headline mt-8 mb-4 text-2xl">Mission objectives</h2>
          <ObjectivesClient challenge={challenge} myHeroId={myHero?.id ?? null} />

          {participants.length > 0 && (
            <section className="mt-10" aria-label="Heroes on this challenge">
              <h2 className="hx-headline m-0 text-2xl">On this journey</h2>
              <ul className="mt-4 flex flex-col gap-2 p-0">
                {participants.map(({ hero, status }) => (
                  <li key={hero.id}>
                    <Link
                      href={`/heroes/${hero.slug}`}
                      className="flex items-center gap-3 rounded-2xl border-2 px-3 py-2"
                      style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }}
                    >
                      <HeroAvatar hero={hero} size={40} />
                      <span className="min-w-0 flex-1 truncate font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                        {hero.display_name}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-1 font-mono text-[0.62rem] font-black tracking-[0.14em] uppercase"
                        style={
                          status === "completed"
                            ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)" }
                            : { border: "2px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }
                        }
                      >
                        {status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </article>
    </main>
  );
}
