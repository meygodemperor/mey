import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import WorldForm from "@/components/WorldForm";
import { formatMetric } from "@/lib/format";
import { loadWorlds, requireSeat } from "@/lib/server-data";
import type { World } from "@/lib/board-types";

export const metadata: Metadata = {
  title: "Target worlds",
  description: "MeyGalaxy target-world dossier library — JPL SBDB catalogue snapshot plus user-entered dossiers.",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-[0.68rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        {label}
      </dt>
      <dd className="m-0 font-mono text-sm">{value}</dd>
    </div>
  );
}

function WorldCard({ world }: { world: World }) {
  const catalogue = world.kind === "catalogue";
  return (
    <MeyCard>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="m-0 text-xl font-bold">
          {world.name}
          {world.designation ? <span className="font-mono text-sm font-normal opacity-60"> · {world.designation}</span> : null}
        </h2>
        <MeyTag variant={catalogue ? "default" : "secondary"}>{catalogue ? "Catalogue" : "User dossier"}</MeyTag>
      </div>
      <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        {world.class ?? "Class not recorded"}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Diameter" value={world.diameter_km !== null ? `${formatMetric(world.diameter_km)} km` : "—"} />
        <Stat label="Density" value={world.density_g_cm3 !== null ? `${formatMetric(world.density_g_cm3)} g/cm³` : "not in source"} />
        <Stat label="Abs. magnitude" value={world.abs_mag_h !== null ? formatMetric(world.abs_mag_h) : "—"} />
        <Stat label="Orbit period" value={world.orbit_period_d !== null ? `${formatMetric(world.orbit_period_d)} d` : "—"} />
        <Stat label="Semi-major axis" value={world.semimajor_au !== null ? `${formatMetric(world.semimajor_au)} au` : "—"} />
        <Stat label="Rotation" value={world.rotation_h !== null ? `${formatMetric(world.rotation_h)} h` : "—"} />
      </dl>
      <p className="mt-4 border-t pt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)", borderColor: "var(--mey-line)" }}>
        Source: {world.source}
        {world.source_fetched_on ? ` · fetched ${world.source_fetched_on}` : ""}
        {world.source_ref ? ` · ref: ${world.source_ref}` : ""}
      </p>
      {world.notes && world.kind === "user" ? <p className="mt-2 text-sm">{world.notes}</p> : null}
    </MeyCard>
  );
}

export default async function WorldsPage() {
  const { client } = await requireSeat();
  const worlds = await loadWorlds(client);
  const catalogue = worlds.filter((w) => w.kind === "catalogue").length;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <GalaxySeatMandalaTabs />
      <MeyPageHeader
        kicker="Abyss seat — target worlds"
        title="Target worlds dossier library"
        description={
          <p>
            {catalogue} catalogue snapshots from the NASA JPL Small-Body Database (fetched 2026-12-17,
            labelled on every row), plus dossiers you add yourself. The first-choice source,
            api.le-systeme-solaire.net, was probed on 2026-12-17 and returned HTTP 401 (API key
            required) — so the keyless JPL snapshot shipped instead. Unknowns stay blank: Hygiea has
            no density in SBDB and none is invented here.
          </p>
        }
      />
      <div>
        <WorldForm />
      </div>
      <section aria-label="Dossiers" className="grid gap-4 lg:grid-cols-2">
        {worlds.map((w) => (
          <WorldCard key={w.id} world={w} />
        ))}
      </section>
    </main>
  );
}
