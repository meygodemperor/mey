"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeySelect, MeyTable, MeyTag } from "@meymatrix/ui";
import { SIM_MODEL } from "@/lib/simulate";
import { formatMetric } from "@/lib/format";
import type { Mission, Simulation } from "@/lib/board-types";

interface Props {
  missions: Mission[];
  simulations: Simulation[];
  labels: Record<string, string>;
}

export default function SimulatePanel({ missions, simulations, labels }: Props) {
  const router = useRouter();
  const [missionId, setMissionId] = useState(missions[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastHash, setLastHash] = useState<string | null>(null);

  const mission = missions.find((m) => m.id === missionId) ?? missions[0] ?? null;
  const history = useMemo(
    () => (mission ? simulations.filter((s) => s.mission_id === mission.id).sort((a, b) => a.tick_no - b.tick_no) : []),
    [simulations, mission],
  );
  const nextTick = history.length ? Math.max(...history.map((s) => s.tick_no)) + 1 : 1;
  const latest = history[history.length - 1] ?? null;

  async function runTick(tick: number) {
    if (!mission) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/simulations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mission_id: mission.id,
          design_id: mission.design_id,
          world_id: mission.world_id,
          tick_no: tick,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `failed (${res.status})`);
      }
      const j = (await res.json()) as { simulation: Simulation };
      setLastHash(j.simulation.outputs.inputs_hash);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!mission) {
    return (
      <MeyCard>
        <p className="m-0 text-sm">
          No mission to simulate yet — create one in Missions (a design + a target world), then run
          ticks here.
        </p>
      </MeyCard>
    );
  }

  const rows = history.map((s) => ({
    tick: String(s.tick_no),
    phase: s.outputs.phase,
    mined: formatMetric(s.outputs.mined_kg),
    refined: formatMetric(s.outputs.refined_metal_kg),
    built: `${formatMetric(s.outputs.build_fraction * 100)}%`,
    hash: s.outputs.inputs_hash,
  }));

  return (
    <div className="flex flex-col gap-6">
      <MeyCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="sim-mission" className="font-mono text-[0.68rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              Mission
            </label>
            <MeySelect id="sim-mission" value={missionId} onChange={(e) => { setMissionId(e.target.value); setLastHash(null); }}>
              {missions.map((m) => (
                <option key={m.id} value={m.id}>
                  {labels[m.id] ?? m.name}
                </option>
              ))}
            </MeySelect>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MeyTag variant="default">Simulation — not telemetry</MeyTag>
            <MeyButton disabled={busy} onClick={() => void runTick(nextTick)}>
              {busy ? "Running…" : `Run tick ${nextTick}`}
            </MeyButton>
            {latest ? (
              <MeyButton variant="secondary" disabled={busy} onClick={() => void runTick(latest.tick_no)}>
                Replay tick {latest.tick_no}
              </MeyButton>
            ) : null}
          </div>
        </div>
        <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          One tick = one sol of simulated work. Outputs are a pure function of the design budgets,
          the world dossier and the tick number — replaying a tick returns the identical row and
          hash. Model: mining {formatMetric(SIM_MODEL.mining_kg_per_refinery_tick)} kg/refinery/tick scaled by
          richness, refinery yield {SIM_MODEL.refinery_yield}, fabrication{" "}
          {SIM_MODEL.fabrication_kg_per_bay_tick} kg/bay/tick, daughter probe ={" "}
          {Math.round(SIM_MODEL.replication_fraction * 100)}% of design mass. Assumptions, not measurements.
        </p>
        {latest ? (
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Latest: tick {latest.outputs.tick_no} · phase {latest.outputs.phase} · mined{" "}
            {formatMetric(latest.outputs.mined_kg)} kg · refined {formatMetric(latest.outputs.refined_metal_kg)} kg ·
            fabricated {formatMetric(latest.outputs.fabricated_kg)} kg · build{" "}
            {formatMetric(latest.outputs.build_fraction * 100)}% · progress{" "}
            {formatMetric(latest.outputs.mission_progress * 100)}% · hash {latest.outputs.inputs_hash}
            {lastHash && lastHash === latest.outputs.inputs_hash ? " · replay matches ✓" : ""}
          </p>
        ) : (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No ticks run yet for this mission.
          </p>
        )}
        {latest?.outputs.warnings.length ? (
          <ul className="mt-2 flex flex-col gap-1 p-0 text-sm">
            {latest.outputs.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        ) : null}
        {error ? (
          <p role="alert" className="mt-2 text-sm">
            {error}
          </p>
        ) : null}
      </MeyCard>

      {rows.length ? (
        <MeyCard>
          <MeyTable
            caption="Simulation tick history"
            columns={[
              { key: "tick", label: "Tick", align: "end" },
              { key: "phase", label: "Phase" },
              { key: "mined", label: "Mined kg", align: "end" },
              { key: "refined", label: "Refined kg", align: "end" },
              { key: "built", label: "Build", align: "end" },
              { key: "hash", label: "Inputs hash" },
            ]}
            rows={rows}
          />
        </MeyCard>
      ) : null}
    </div>
  );
}
