import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import { AcceptQuestButton, ObjectiveBoard } from "@/components/QuestActions";
import { CoverPlate, PoolBar, StatusChip } from "@/components/QuestBits";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatPts } from "@/lib/format";
import { myProfile } from "@/lib/session";
import { getAcceptancesForHero, getAcceptancesForOwner, getQuests } from "@/lib/server-data";
import type { AcceptanceView } from "@/lib/types";

export const metadata: Metadata = {
  title: "Quests — accept, track, prove",
  description:
    "Browse player-built quests, accept one, tick objectives offline-first, and close quorum 2 proof: owner attest + participant confirm.",
  alternates: { canonical: "/quests" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

function AcceptanceCard({
  a,
  canTrack,
  canOwnerAttest,
}: {
  a: AcceptanceView;
  canTrack: boolean;
  canOwnerAttest: boolean;
}) {
  return (
    <MeyCard>
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={a.quest.status} />
          <span className="font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
            {a.quest.worldName} · {a.quest.place} · hero {a.hero.display_name} · {a.status}
          </span>
        </div>
        <h3 className="m-0 text-lg" style={{ color: "var(--mey-text)" }}>{a.quest.title}</h3>
        {a.progress_note && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>“{a.progress_note}”</p>
        )}
        <ObjectiveBoard
          acceptanceId={a.id}
          objectives={a.quest.objectives}
          checkedIds={a.checkedObjectiveIds}
          status={a.status}
          attestKinds={a.attestKinds}
          canTrack={canTrack}
          canOwnerAttest={canOwnerAttest}
        />
      </div>
    </MeyCard>
  );
}

export default async function QuestsPage() {
  const me = await myProfile();
  const [quests, mine, attestQueue] = await Promise.all([
    getQuests(),
    me ? getAcceptancesForHero(me.id) : Promise.resolve([]),
    me ? getAcceptancesForOwner(me.id) : Promise.resolve([]),
  ]);
  const myQuestIds = new Set(mine.map((a) => a.quest_id));
  const open = quests.filter((q) => q.status === "open" || q.status === "in_play");

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyagency_quests", "meyagency_acceptances", "meyagency_attestations"]} />
      <SeatTabs />
      <div className="mt-8">
        <MeyPageHeader
          align="left"
          kicker="💧 Water seat — Quests"
          title="Run the quest. Prove it twice."
          description={
            <p>
              Accept a quest, tick its objectives as you go (saved offline-first, synced on reconnect), submit proof,
              then close the loop: your confirm plus the owner&apos;s attest. Quorum 2 completes the quest, mints your
              reward, and settles the market — once.
            </p>
          }
        />
      </div>

      {me ? (
        <>
          <h2 className="mt-10 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            My quest board
          </h2>
          {mine.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {mine.map((a) => (
                <AcceptanceCard key={a.id} a={a} canTrack canOwnerAttest={false} />
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--mey-text-muted)" }}>Nothing accepted yet — pick a quest below.</p>
          )}

          <h2 className="mt-12 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Proofs awaiting your attest (quests you own)
          </h2>
          {attestQueue.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {attestQueue.map((a) => (
                <AcceptanceCard key={a.id} a={a} canTrack={false} canOwnerAttest />
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--mey-text-muted)" }}>No hero runs are on your quests yet.</p>
          )}
        </>
      ) : (
        <p className="mt-10 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=%2Fquests" className="underline underline-offset-4">Log in</Link> to accept quests
          and track objectives. Browsing is public.
        </p>
      )}

      <h2 className="mt-12 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
        Open quests
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {open.map((q) => (
          <MeyCard key={q.id}>
            <div className="grid gap-3">
              <CoverPlate photo={q.photo} alt={`${q.title} cover`} />
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip status={q.status} />
                <span className="font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                  {q.worldName} · by {q.owner.display_name}
                </span>
              </div>
              <h3 className="m-0 text-xl" style={{ color: "var(--mey-text)" }}>{q.title}</h3>
              <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{q.brief}</p>
              <p className="m-0 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                📍 {q.place || "Somewhere"} · reward {formatPts(q.reward_points)} · {q.acceptanceCount} hero(es) on it ·{" "}
                <Link href="/places" className="underline underline-offset-4">map pin</Link>
              </p>
              <ul className="grid gap-1 text-sm" style={{ color: "var(--mey-text)" }}>
                {q.objectives.map((o, i) => (
                  <li key={o.id}>
                    {i + 1}. {o.label}
                  </li>
                ))}
              </ul>
              <PoolBar pool={q.pool} />
              <div>
                {me && myQuestIds.has(q.id) ? (
                  <span className="font-mono text-xs" style={{ color: "var(--mey-accent2)" }}>
                    ✓ on your board above
                  </span>
                ) : (
                  <AcceptQuestButton questId={q.id} signedIn={Boolean(me)} />
                )}
              </div>
            </div>
          </MeyCard>
        ))}
      </div>

      {quests.some((q) => q.settlement) && (
        <>
          <h2 className="mt-12 mb-4 text-2xl" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Settled quests
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {quests
              .filter((q) => q.settlement)
              .map((q) => (
                <MeyCard key={q.id}>
                  <div className="grid gap-2">
                    <div className="flex items-center gap-2">
                      <StatusChip status={q.status} />
                      {q.settlement && (
                        <span className="font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                          pool {formatPts(q.settlement.pool_total)} → paid {formatPts(q.settlement.payout_total)} ·{" "}
                          {q.settlement.outcome}
                        </span>
                      )}
                    </div>
                    <h3 className="m-0 text-lg" style={{ color: "var(--mey-text)" }}>{q.title}</h3>
                    <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{q.brief}</p>
                  </div>
                </MeyCard>
              ))}
          </div>
        </>
      )}
    </section>
  );
}
