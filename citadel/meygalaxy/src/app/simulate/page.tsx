import type { Metadata } from "next";
import Link from "next/link";
import { MeyPageHeader } from "@meymatrix/ui";
import SimulatePanel from "@/components/SimulatePanel";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import { loadDesigns, loadMissions, loadSimulations, loadWorlds, requireSeat } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Simulation ticks",
  description: "MeyGalaxy deterministic simulation — user-driven ticks computed from design budgets and world dossiers. Simulation only, never telemetry.",
};

export default async function SimulatePage() {
  const { client, profile } = await requireSeat();
  const [missions, designs, worlds, simulations] = await Promise.all([
    loadMissions(client),
    loadDesigns(client),
    loadWorlds(client),
    loadSimulations(client),
  ]);
  const designById = new Map(designs.map((d) => [d.id, d]));
  const worldById = new Map(worlds.map((w) => [w.id, w]));
  const labels: Record<string, string> = Object.fromEntries(
    missions.map((m) => [
      m.id,
      `${m.name} — ${designById.get(m.design_id)?.name ?? "design"} → ${worldById.get(m.world_id)?.name ?? "world"}`,
    ]),
  );

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <GalaxySeatMandalaTabs />
      <MeyPageHeader
        kicker="Wheel seat — simulation ticks"
        title="Simulation ticks"
        description={
          <p>
            Deterministic, user-driven simulation: mining, refinement and replication progress
            computed from the design's derived budgets plus the target dossier. Every number here
            is a <strong>simulation</strong> — there is no probe, no telemetry, no live feed.
            {profile.role === "reviewer"
              ? " As reviewer you can study the tick math in the research log; ticks run under the design owner's seat."
              : ""}
          </p>
        }
      />
      <SimulatePanel missions={missions} simulations={simulations} labels={labels} />
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        New mission? <Link href="/missions" className="font-semibold underline underline-offset-4">Plan it in Missions</Link> —
        a design, a world, and an ordered phase chain.
      </p>
    </main>
  );
}
