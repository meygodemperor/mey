import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import { CreateCrewForm, JoinCrewButton, SignHeroButton, SigningRespondButtons } from "@/components/CallActions";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { myProfile } from "@/lib/session";
import { getCrews, getProfiles, getQuests, getSignings } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Call — crews and signings",
  description: "The agency roster: signings between founders and heroes, and crews mustered for quests.",
  alternates: { canonical: "/call" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function CallPage() {
  const [signings, crews, profiles, quests, me] = await Promise.all([
    getSignings(),
    getCrews(),
    getProfiles(),
    getQuests(),
    myProfile(),
  ]);
  const heroes = [...profiles.values()].filter((p) => p.kind === "hero");
  const signedWithMe = new Set(signings.filter((s) => me && s.agency_id === me.id).map((s) => s.hero_id));

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyagency_signings", "meyagency_crews", "meyagency_crew_members"]} />
      <MeyPageHeader
        align="left"
        kicker="💨 Air seat — Call"
        title="The call: sign heroes, muster crews"
        description={
          <p>
            An agency is its roster. Founders sign heroes; heroes accept the signing; crews muster around a quest
            and run it together. Signing is a promise, not a payment — points only move through quests and stakes.
          </p>
        }
      />

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <MeyCard>
          <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Signings
          </h2>
          {me ? (
            <ul className="grid gap-3">
              {signings.map((s) => (
                <li key={s.id} className="rounded p-3" style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line)" }}>
                  <p className="m-0 text-sm" style={{ color: "var(--mey-text)" }}>
                    <strong>{s.agency.display_name}</strong> → <strong>{s.hero.display_name}</strong>{" "}
                    <MeyTag>{s.status}</MeyTag>
                  </p>
                  {s.note && (
                    <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>“{s.note}”</p>
                  )}
                  {s.status === "pending" && me.id === s.hero_id && (
                    <div className="mt-2 flex gap-2">
                      <SigningRespondButtons agencyId={s.agency_id} action="accept" actionLabel="Accept signing ✓" />
                      <SigningRespondButtons agencyId={s.agency_id} action="release" actionLabel="Decline" variant="outline" />
                    </div>
                  )}
                </li>
              ))}
              {!signings.length && (
                <li className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No signings yet.</li>
              )}
            </ul>
          ) : (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              <Link href="/login?next=%2Fcall" className="underline underline-offset-4">Log in</Link> to sign heroes
              or answer a signing.
            </p>
          )}
        </MeyCard>

        <MeyCard>
          <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Heroes on the roster
          </h2>
          <ul className="grid gap-3">
            {heroes.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 text-sm" style={{ color: "var(--mey-text)" }}>
                <span>
                  <strong>{h.display_name}</strong>{" "}
                  <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {h.handle} · {h.city || "—"}
                  </span>
                </span>
                {me && me.id !== h.id && !signedWithMe.has(h.id) && (
                  <SignHeroButton heroId={h.id} heroName={h.display_name} />
                )}
                {me && signedWithMe.has(h.id) && (
                  <span className="font-mono text-xs" style={{ color: "var(--mey-accent2)" }}>signing open</span>
                )}
              </li>
            ))}
          </ul>
        </MeyCard>
      </div>

      <h2 className="mt-12 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
        Crews
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {crews.map((c) => (
          <MeyCard key={c.id}>
            <div className="grid gap-2">
              <h3 className="m-0 text-lg" style={{ color: "var(--mey-text)" }}>
                {c.name}{" "}
                {c.iJoined && (
                  <span className="font-mono text-[0.65rem]" style={{ color: "var(--mey-accent2)" }}>· you&apos;re in</span>
                )}
              </h3>
              <p className="m-0 font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                captain {c.captain.display_name}
                {c.questTitle ? ` · mustered for “${c.questTitle}”` : ""}
              </p>
              {c.motto && <p className="m-0 text-sm italic" style={{ color: "var(--mey-text-muted)" }}>“{c.motto}”</p>}
              <p className="m-0 text-sm" style={{ color: "var(--mey-text)" }}>
                {c.members.map((m) => m.display_name).join(" · ") || "No members yet"}
              </p>
              {me && !c.iJoined && <JoinCrewButton crewId={c.id} />}
            </div>
          </MeyCard>
        ))}
      </div>

      {me && (
        <MeyCard className="mt-8">
          <h3 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Muster a crew
          </h3>
          <CreateCrewForm quests={quests.filter((q) => q.status === "open" || q.status === "in_play").map((q) => ({ id: q.id, title: q.title }))} />
        </MeyCard>
      )}
    </section>
  );
}
