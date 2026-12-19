import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MeyCard, MeyIcon, MeyPageHeader } from "@meymatrix/ui";
import { formatNumber } from "@/lib/format";
import { getDeeds, getMyRanking, getNotifications } from "@/lib/server-data";
import { sessionHero } from "@/lib/session";
import { DeedCard } from "@/components/DeedCard";
import LogDeedForm from "@/components/LogDeedForm";
import ProfileForm from "@/components/ProfileForm";

export const metadata: Metadata = {
  title: "Your Hero Office",
  description: "Your MeyHero profile, points statement summary, deeds and notifications.",
  alternates: { canonical: "/hero" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16";

export default async function HeroSeatPage() {
  const session = await sessionHero();
  if (!session) redirect("/login?next=%2Fhero");
  const me = session.hero;
  const [ranking, myDeeds, notifications] = await Promise.all([
    getMyRanking(),
    getDeeds({ authorId: me.id, limit: 30 }),
    getNotifications(me.id),
  ]);
  const unread = notifications.filter((n) => !n.read_at).length;

  return (
    <section className={SECTION}>
      <MeyPageHeader
        align="left"
        kicker="☀ Sun seat"
        title={`${me.display_name} — your office`}
        description={
          <p>
            {me.handle} · {me.path} path{me.city ? ` · ${me.city}` : ""}. Rank is public
            office here: minted by verified deeds, audited by neighbours.
          </p>
        }
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MeyCard className="p-5 text-left">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>
            All-time points
          </p>
          <p className="mt-1 text-3xl font-bold" style={{ color: "var(--mey-warning)" }}>
            {formatNumber(ranking?.all_points ?? 0)}
          </p>
          <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
            from the ledger — never typed twice
          </p>
        </MeyCard>
        <MeyCard className="p-5 text-left">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>
            This week
          </p>
          <p className="mt-1 text-3xl font-bold" style={{ color: "var(--mey-warning)" }}>
            {formatNumber(ranking?.week_points ?? 0)}
          </p>
          <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>trailing 7 days of mints</p>
        </MeyCard>
        <MeyCard className="p-5 text-left">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>
            Level · streak
          </p>
          <p className="mt-1 text-3xl font-bold" style={{ color: "var(--mey-text)" }}>
            Lv{ranking?.level ?? 1}
            <span className="ml-2 inline-flex items-center gap-1 align-middle text-base" style={{ color: "var(--mey-warning)" }}>
              <MeyIcon name="flame" size={16} />
              {ranking?.streak_days ?? 0}d
            </span>
          </p>
          <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
            {ranking?.verified_mints ?? 0} verified deeds minted
          </p>
        </MeyCard>
        <MeyCard className="p-5 text-left">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>
            Notifications
          </p>
          <p className="mt-1 text-3xl font-bold" style={{ color: "var(--mey-text)" }}>
            {unread}
          </p>
          <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>unread — attestations & verifications</p>
        </MeyCard>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <MeyCard className="p-6 text-left">
          <h2 className="mb-4 text-xl font-bold" style={{ color: "var(--mey-text)" }}>
            Profile — the power you&apos;re developing
          </h2>
          {me.bio && (
            <p className="mb-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {me.bio}
            </p>
          )}
          <ProfileForm hero={me} />
        </MeyCard>
        <div className="flex flex-col gap-6">
          <MeyCard className="p-6 text-left">
            <h2 className="mb-4 text-xl font-bold" style={{ color: "var(--mey-text)" }}>
              Log a deed
            </h2>
            <LogDeedForm myPath={me.path} />
          </MeyCard>
          <MeyCard className="p-6 text-left">
            <h2 className="mb-3 text-xl font-bold" style={{ color: "var(--mey-text)" }}>
              Latest word from the streets
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Quiet wire. Log a deed and the attestations will find you.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {notifications.slice(0, 6).map((n) => (
                  <li key={n.id} className="text-sm" style={{ color: n.read_at ? "var(--mey-text-muted)" : "var(--mey-text)" }}>
                    {n.href ? (
                      <Link href={n.href} className="underline-offset-2 hover:underline">
                        {n.text}
                      </Link>
                    ) : (
                      n.text
                    )}
                  </li>
                ))}
              </ul>
            )}
          </MeyCard>
        </div>
      </div>

      <div className="mt-12">
        <MeyPageHeader
          align="left"
          title="My deeds"
          description={<p>Pending deeds climb toward quorum; verified deeds hold office in the Archive.</p>}
        />
        {myDeeds.length === 0 ? (
          <MeyCard className="mt-6 p-6 text-left">
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No deeds yet. Powers are made — log the first one above and neighbours will audit it into office.
            </p>
          </MeyCard>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {myDeeds.map((d) => (
              <DeedCard key={d.id} deed={d} signedIn myHeroId={me.id} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
