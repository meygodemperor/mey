import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import MissionPanels from "@/components/MissionPanels";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import { formatMetric } from "@/lib/format";
import { deriveBudgets, deriveReadiness } from "@/lib/simulate";
import {
  loadDesignParts,
  loadDesigns,
  loadMissions,
  loadParts,
  loadPhases,
  loadWorlds,
  requireSeat,
} from "@/lib/server-data";
import type { Mission } from "@/lib/board-types";

export const metadata: Metadata = {
  title: "Mission plans",
  description: "MeyGalaxy mission plans — probe to target chains with build-out phases and derived readiness.",
};

export default async function MissionsPage() {
  const { client } = await requireSeat();
  const [missions, designs, worlds, parts, composition, phases] = await Promise.all([
    loadMissions(client),
    loadDesigns(client),
    loadWorlds(client),
    loadParts(client),
    loadDesignParts(client),
    loadPhases(client),
  ]);
  const designById = new Map(designs.map((d) => [d.id, d]));
  const worldById = new Map(worlds.map((w) => [w.id, w]));
  const phasesFor = (missionId: string) => phases.filter((p) => p.mission_id === missionId).sort((a, b) => a.seq - b.seq);

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <GalaxySeatMandalaTabs />
      <MeyPageHeader
        kicker="Lightning seat — mission plans"
        title="Mission plans"
        description={
          <p>
            Chains from probe to target: design → world → build-out phases. Readiness is derived from
            the design budgets, the dossier and the phase chain — a mission counts ready only when
            every check passes. Then prove it in the simulation seat.
          </p>
        }
        actions={<MeyButton href="/simulate">Open simulation</MeyButton>}
      />
      <MissionPanels missions={missions} designs={designs} worlds={worlds} />

      <section aria-label="Your missions" className="flex flex-col gap-4">
        {missions.length === 0 ? (
          <MeyCard>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No missions yet. Plan one above — Seedling-1 rev2 to Psyche is the seeded example chain
              once you are in as the researcher.
            </p>
          </MeyCard>
        ) : null}
        {missions.map((m: Mission) => {
          const design = designById.get(m.design_id);
          const world = worldById.get(m.world_id);
          const mPhases = phasesFor(m.id);
          const budgets = design
            ? deriveBudgets(parts, composition.filter((l) => l.design_id === design.id))
            : null;
          const checks = design && world && budgets ? deriveReadiness({ budgets, world, phases: mPhases }) : [];
          const passed = checks.filter((c) => c.ok).length;
          return (
            <MeyCard key={m.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="m-0 text-xl font-bold">{m.name}</h2>
                <MeyTag variant={checks.length && passed === checks.length ? "default" : "secondary"}>
                  {checks.length ? `Readiness ${passed}/${checks.length}` : m.status}
                </MeyTag>
              </div>
              <p className="mt-1 font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {design ? `${design.name} rev ${design.revision}` : "design missing"} →{" "}
                {world ? `${world.name} (${world.kind})` : "world missing"}
                {budgets ? ` · ${formatMetric(budgets.mass_kg)} kg · margin ${formatMetric(budgets.power_margin_w)} W` : ""}
              </p>
              {m.notes ? <p className="mt-2 text-sm">{m.notes}</p> : null}
              {mPhases.length ? (
                <ol className="mt-3 flex flex-col gap-1 p-0 text-sm">
                  {mPhases.map((p) => (
                    <li key={p.id}>
                      <span className="font-mono">{p.seq}.</span> <strong>{p.phase}</strong>
                      {p.label ? ` — ${p.label}` : ""} <span className="opacity-60">({p.duration_ticks} ticks)</span>
                    </li>
                  ))}
                </ol>
              ) : null}
              {checks.length ? (
                <ul className="mt-3 flex flex-col gap-1 p-0 text-sm">
                  {checks.map((c) => (
                    <li key={c.label}>
                      <span aria-hidden>{c.ok ? "✓" : "○"}</span> {c.label} —{" "}
                      <span style={{ color: "var(--mey-text-muted)" }}>{c.detail}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-3">
                <Link href="/simulate" className="text-sm font-semibold underline underline-offset-4">
                  Run it in the simulation seat →
                </Link>
              </p>
            </MeyCard>
          );
        })}
      </section>
    </main>
  );
}
