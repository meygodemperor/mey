"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import { PHASE_KINDS, type Design, type Mission, type World } from "@/lib/board-types";

interface Props {
  missions: Mission[];
  designs: Design[];
  worlds: World[];
}

export default function MissionPanels({ missions, designs, worlds }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function postMission(body: Record<string, unknown>) {
    const res = await fetch("/api/missions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(j.error ?? `failed (${res.status})`);
    }
  }

  async function createMission(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await postMission({
        action: "create",
        name: String(fd.get("name") ?? ""),
        design_id: String(fd.get("design_id") ?? ""),
        world_id: String(fd.get("world_id") ?? ""),
      });
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function addPhase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await postMission({
        action: "phase-add",
        mission_id: String(fd.get("mission_id") ?? ""),
        phase: String(fd.get("phase") ?? ""),
        label: String(fd.get("label") ?? ""),
        duration_ticks: String(fd.get("duration_ticks") ?? "1"),
      });
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const field = "grid gap-1.5";
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <MeyCard>
        <h2 className="m-0 text-lg font-bold">New mission plan</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          A chain: one probe design → one target world → build-out phases. Readiness derives below.
        </p>
        <form onSubmit={createMission} className="mt-4 grid gap-3">
          <div className={field}>
            <MeyLabel htmlFor="m-name">Mission name *</MeyLabel>
            <MeyInput id="m-name" name="name" required placeholder="e.g. Ceres Ice Survey — Seedling-1" />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="m-design">Probe design</MeyLabel>
            <MeySelect id="m-design" name="design_id" required defaultValue="">
              <option value="" disabled>
                {designs.length ? "Pick a design" : "No designs yet — build one in Probes"}
              </option>
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} rev {d.revision}
                </option>
              ))}
            </MeySelect>
          </div>
          <div className={field}>
            <MeyLabel htmlFor="m-world">Target world</MeyLabel>
            <MeySelect id="m-world" name="world_id" required defaultValue="">
              <option value="" disabled>
                Pick a world
              </option>
              {worlds.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.kind})
                </option>
              ))}
            </MeySelect>
          </div>
          <MeyButton type="submit" disabled={busy || designs.length === 0}>
            {busy ? "Working…" : "Create mission"}
          </MeyButton>
        </form>
      </MeyCard>

      <MeyCard>
        <h2 className="m-0 text-lg font-bold">Append a build-out phase</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Phases run in order: transit → anchor → mine → refine → replicate → seed. The simulation
          tick reads this plan to name the current phase.
        </p>
        <form onSubmit={addPhase} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className={field}>
            <MeyLabel htmlFor="ph-mission">Mission</MeyLabel>
            <MeySelect id="ph-mission" name="mission_id" required defaultValue="">
              <option value="" disabled>
                {missions.length ? "Pick a mission" : "No missions yet"}
              </option>
              {missions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </MeySelect>
          </div>
          <div className={field}>
            <MeyLabel htmlFor="ph-kind">Phase</MeyLabel>
            <MeySelect id="ph-kind" name="phase" defaultValue="mine">
              {PHASE_KINDS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </MeySelect>
          </div>
          <div className={field}>
            <MeyLabel htmlFor="ph-label">Label</MeyLabel>
            <MeyInput id="ph-label" name="label" placeholder="e.g. Mine feedstock" />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="ph-duration">Duration (ticks) *</MeyLabel>
            <MeyInput id="ph-duration" name="duration_ticks" type="number" min="1" defaultValue="10" required />
          </div>
          <div className="sm:col-span-2">
            <MeyButton type="submit" variant="secondary" disabled={busy || missions.length === 0}>
              Append phase
            </MeyButton>
          </div>
        </form>
        {error ? (
          <p role="alert" className="mt-3 text-sm">
            {error}
          </p>
        ) : null}
      </MeyCard>
    </div>
  );
}
