import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import { formatMetric } from "@/lib/format";
import {
  loadDesigns,
  loadMissions,
  loadResearch,
  loadSimulations,
  loadWorlds,
  requireSeat,
} from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Galaxy dashboard",
  description:
    "MeyGalaxy seat selector: target worlds, probe design studio, simulation ticks, mission plans and the research log.",
};

const SEATS = [
  { href: "/worlds", title: "Worlds", line: "Target dossiers — JPL SBDB catalogue snapshot, honestly labelled." },
  { href: "/probes", title: "Probes", line: "Design studio — parts catalogue, revisions, derived budgets." },
  { href: "/simulate", title: "Simulate", line: "Deterministic ticks — mining, refinement, replication. Simulation only." },
  { href: "/missions", title: "Missions", line: "Plans — probe → target chains with build-out phases and readiness." },
  { href: "/research", title: "Research", line: "Team log — audits, derivations, findings, questions." },
] as const;

export default async function DashboardPage() {
  const { client, profile } = await requireSeat();
  const [worlds, designs, missions, simulations, research] = await Promise.all([
    loadWorlds(client),
    loadDesigns(client),
    loadMissions(client),
    loadSimulations(client),
    loadResearch(client),
  ]);
  const latestSim = simulations[0] ?? null;
  const catalogueCount = worlds.filter((w) => w.kind === "catalogue").length;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <MeyPageHeader
        kicker="Tree seat — Frontier layer"
        title={`Galaxy dashboard — ${profile.display_name}`}
        description={
          <p>
            Superplanetary Enhancements, worked as engineering: pick a seat on the mandala. Earth is
            the first patient, not the last — MeyGalaxy designs the machines that copy themselves,
            land, mine, refine and build, seeding dead worlds with industry before any human arrives.
          </p>
        }
      />
      <GalaxySeatMandalaTabs />
      {/* Selector clearance: the expanded mandala stage centres on the
          viewport (Avatar seat pattern) — keep the summary below it. */}
      <div aria-hidden="true" className="min-h-[26rem] sm:min-h-[30rem]" />

      <section aria-label="Seat summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Dossiers
          </p>
          <p className="mt-1 text-3xl font-bold">{worlds.length}</p>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {catalogueCount} catalogue (JPL SBDB, 2026-12-17) + yours
          </p>
        </MeyCard>
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Designs
          </p>
          <p className="mt-1 text-3xl font-bold">{designs.length}</p>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {designs.length ? `${designs[designs.length - 1].name} rev ${designs[designs.length - 1].revision} latest` : "none yet"}
          </p>
        </MeyCard>
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Missions
          </p>
          <p className="mt-1 text-3xl font-bold">{missions.length}</p>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {missions[0]?.name ?? "none planned"}
          </p>
        </MeyCard>
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Simulation ticks
          </p>
          <p className="mt-1 text-3xl font-bold">{simulations.length}</p>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {latestSim
              ? `tick ${latestSim.tick_no} · ${latestSim.outputs.phase} · hash ${latestSim.outputs.inputs_hash}`
              : "run your first tick in Simulate"}
          </p>
        </MeyCard>
      </section>

      {latestSim ? (
        <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Latest simulated tick (not telemetry): mined {formatMetric(latestSim.outputs.mined_kg)} kg ·
          refined {formatMetric(latestSim.outputs.refined_metal_kg)} kg · build{" "}
          {formatMetric(latestSim.outputs.build_fraction * 100)}%
        </p>
      ) : null}

      <section aria-label="All seats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SEATS.map((s) => (
          <MeyCard key={s.href}>
            <h2 className="m-0 text-lg font-bold">
              <Link href={s.href} className="underline-offset-4 hover:underline">
                {s.title}
              </Link>
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {s.line}
            </p>
          </MeyCard>
        ))}
      </section>

      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        {research.length} research-log entries · signed in as {profile.role}. Simulation outputs are
        labelled simulation everywhere; nothing on this site is presented as real probe telemetry.
      </p>
    </main>
  );
}
