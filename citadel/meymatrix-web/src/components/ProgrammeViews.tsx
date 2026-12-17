import { MeyCard, MeyTag } from "@meymatrix/ui";
import type { Catalogue, EnrolmentRow } from "@/lib/board-types";
import { programmeProgress, scenarioStats, type ScenarioStats } from "@/lib/matrix";
import type { SessionRow } from "@/lib/board-types";
import EnrolButton from "./EnrolButton";
import { EmptyNote } from "./BoardBits";

export function ProgrammeLibrary({
  catalogue,
  enrolments,
}: {
  catalogue: Catalogue;
  enrolments: EnrolmentRow[];
}) {
  const enrolled = new Set(enrolments.map((e) => e.programme_id));
  return (
    <div className="grid gap-4">
      {catalogue.programmes.map((p) => (
        <MeyCard key={p.id} className="p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-heading text-2xl font-bold uppercase">{p.title}</h3>
            {p.is_starter && <MeyTag>Starter</MeyTag>}
            <MeyTag variant="secondary">{p.level}</MeyTag>
          </div>
          <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
            {p.blurb}
          </p>
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            slug {p.slug} · {catalogue.stages.filter((s) => s.programme_id === p.id).length} stages
          </p>
          <div className="mt-3">
            <EnrolButton programmeId={p.id} enrolled={enrolled.has(p.id)} />
          </div>
        </MeyCard>
      ))}
      {!catalogue.programmes.length && <EmptyNote>No programmes authored yet.</EmptyNote>}
    </div>
  );
}

export function ProgrammeStages({
  catalogue,
  sessions,
}: {
  catalogue: Catalogue;
  sessions: SessionRow[];
}) {
  const stats: ScenarioStats[] = scenarioStats(sessions);
  return (
    <div className="grid gap-4">
      {catalogue.programmes.map((p) => {
        const prog = programmeProgress(p, catalogue.stages, stats);
        return (
          <MeyCard key={p.id} className="p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-heading text-xl font-bold uppercase">{p.title}</h3>
              <MeyTag variant="secondary">
                {prog.clearedCount}/{prog.stages.length} cleared
              </MeyTag>
            </div>
            <div className="mt-4 grid gap-3">
              {prog.stages.map((st) => (
                <div
                  key={st.id}
                  className="grid gap-1 border-b pb-3 sm:grid-cols-[1fr_auto] sm:items-baseline"
                  style={{ borderColor: "var(--mey-line)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold tracking-[0.16em] uppercase" style={{ color: "var(--observatory-accent)" }}>
                      Stage {st.sort} · {st.scenario_slug}
                    </p>
                    <p className="font-heading text-lg font-semibold uppercase">{st.title}</p>
                    <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      {st.objective}
                    </p>
                  </div>
                  <p className="font-mono text-sm">
                    {st.cleared ? (
                      <span style={{ color: "var(--observatory-accent)" }}>cleared · best {st.best}</span>
                    ) : (
                      <span style={{ color: "var(--mey-text-muted)" }}>
                        best {st.best ?? "—"} of {st.target_score} to clear
                      </span>
                    )}
                  </p>
                  <span className="mx-bar-track sm:col-span-2">
                    <span
                      className="mx-bar-fill block"
                      style={{ width: `${Math.min(100, ((st.best ?? 0) / st.target_score) * 100)}%` }}
                    />
                  </span>
                </div>
              ))}
            </div>
          </MeyCard>
        );
      })}
      {!catalogue.programmes.length && <EmptyNote>No programmes authored yet.</EmptyNote>}
    </div>
  );
}
