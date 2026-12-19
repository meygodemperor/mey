import { MeyCard, MeyTable, MeyTag } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { Eyebrow, EmptyNote } from "@/components/BoardBits";
import { scenarioStats } from "@/lib/matrix";

export const metadata = { title: "Scenarios & equipment — MeyMatrix" };

export default async function ScenariosPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const { catalogue } = board;
  const stats = new Map(scenarioStats(board.sessions).map((s) => [s.scenarioSlug, s]));
  const skillsFor = (scenarioId: string) =>
    catalogue.scenarioSkills
      .filter((l) => l.scenario_id === scenarioId)
      .map((l) => catalogue.skills.find((k) => k.id === l.skill_id)?.title ?? "")
      .filter(Boolean);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <section>
        <Eyebrow>Tree seat · scenarios &amp; equipment</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">The range library</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Every scenario the programmes draw on, the skills each one trains, and your best
          score in it. Below: the kit those runs are made with.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {catalogue.scenarios.map((sc) => {
          const st = stats.get(sc.slug);
          return (
            <MeyCard key={sc.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-xl font-bold uppercase">{sc.title}</h3>
                <MeyTag variant="secondary">{sc.kind}</MeyTag>
                <MeyTag variant="secondary">{sc.difficulty}</MeyTag>
              </div>
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {sc.blurb}
              </p>
              <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                trains: {skillsFor(sc.id).join(" · ") || "—"}
              </p>
              <p className="mt-1 font-mono text-xs">
                {st
                  ? `your best ${st.best ?? "—"} · ${st.attemptsTotal} attempts · ${st.sessions} rows`
                  : "not run yet — failure costs nothing, start ugly"}
              </p>
            </MeyCard>
          );
        })}
      </div>
      {!catalogue.scenarios.length && <EmptyNote>No scenarios authored yet.</EmptyNote>}

      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-bold uppercase">Equipment library</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          The kit list every session assumes. Heart-rate straps feed the composure numbers;
          dead batteries end more sessions than difficulty does.
        </p>
        <div className="mt-3">
          <MeyTable
            caption="Equipment: kind and notes"
            columns={[
              { key: "name", label: "Kit" },
              { key: "kind", label: "Kind" },
              { key: "notes", label: "Notes" },
            ]}
            rows={catalogue.equipment.map((eq) => ({
              name: eq.name,
              kind: eq.kind,
              notes: eq.notes,
            }))}
          />
        </div>
      </MeyCard>
    </div>
  );
}
