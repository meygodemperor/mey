import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { CreateQuestForm, CreateWorldForm } from "@/components/CreateForms";
import { CoverPlate, StatusChip } from "@/components/QuestBits";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatPts } from "@/lib/format";
import { myProfile } from "@/lib/session";
import { getQuests, getWorlds } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Worlds — build quest worlds",
  description: "Player-built quest worlds. Founders publish worlds and quests; heroes run them; the market prices them.",
  alternates: { canonical: "/worlds" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function WorldsPage() {
  const [worlds, quests, me] = await Promise.all([getWorlds(), getQuests(), myProfile()]);
  const myWorlds = me ? worlds.filter((w) => w.owner_id === me.id) : [];

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyagency_worlds", "meyagency_quests"]} />
      <MeyPageHeader
        align="left"
        kicker="🔥 Fire seat — Worlds"
        title="Quest worlds, player-built"
        description={
          <p>
            Every world is a game somebody built: places, rules, quests with objectives. Publish one below and its
            quests open a prediction market the moment they go live — stakes escrow from the points ledger and
            settle on the outcome, once.
          </p>
        }
      />

      {me ? (
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <MeyCard>
            <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              Build a world
            </h2>
            <CreateWorldForm />
          </MeyCard>
          <MeyCard>
            <h2 className="m-0 mb-4" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              Publish a quest
            </h2>
            <CreateQuestForm myWorlds={myWorlds.map((w) => ({ id: w.id, name: w.name }))} />
          </MeyCard>
        </div>
      ) : (
        <p className="mt-8 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=%2Fworlds" className="underline underline-offset-4">Log in</Link> to build a world
          or publish a quest. Browsing is public.
        </p>
      )}

      <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {worlds.map((w) => (
          <MeyCard key={w.id}>
            <div className="grid gap-3">
              <CoverPlate photo={w.photo} alt={`${w.name} cover`} />
              <h3 className="m-0 text-xl" style={{ color: "var(--mey-text)" }}>{w.name}</h3>
              <p className="m-0 font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                by {w.owner.display_name} · {w.questCount} quests · {w.status}
              </p>
              {w.tagline && (
                <p className="m-0 text-sm font-semibold" style={{ color: "var(--mey-accent2)" }}>{w.tagline}</p>
              )}
              <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{w.description}</p>
              <ul className="grid gap-1.5">
                {quests
                  .filter((q) => q.world_id === w.id)
                  .map((q) => (
                    <li key={q.id} className="flex items-center justify-between gap-2 text-sm">
                      <span style={{ color: "var(--mey-text)" }}>
                        <StatusChip status={q.status} /> {q.title}
                      </span>
                      <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                        {formatPts(q.reward_points)}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}
