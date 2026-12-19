import { MeyCard, MeyTag } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { PracticeTabs } from "@/components/SeatTabs";
import { Eyebrow, EmptyNote, Sparkline } from "@/components/BoardBits";
import { scenarioStats, scenarioTitle } from "@/lib/matrix";
import { formatDateShort } from "@/lib/format";

export const metadata = { title: "Scenario trends — MeyMatrix" };

export default async function PracticeTrendsPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const stats = scenarioStats(board.sessions);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <PracticeTabs />
      <section>
        <Eyebrow>Abyss seat · trends shelf</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Best, latest, trending</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Derived per scenario from every row — imported, logged, seeded. Trend is the second
          half&apos;s average minus the first half&apos;s, in score points. Repeat attempts are
          counted, never hidden.
        </p>
      </section>

      {stats.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {stats.map((st) => (
            <MeyCard key={st.scenarioSlug} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-lg font-bold uppercase">
                  {scenarioTitle(board.catalogue, st.scenarioSlug)}
                </h3>
                {st.trend !== null && (
                  <MeyTag variant={st.trend >= 0 ? "default" : "secondary"}>
                    {st.trend >= 0 ? "▲" : "▼"} {st.trend > 0 ? "+" : ""}
                    {st.trend} trend
                  </MeyTag>
                )}
              </div>
              <div className="mt-3">
                <Sparkline
                  scores={st.scores}
                  label={`${scenarioTitle(board.catalogue, st.scenarioSlug)} score history`}
                />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt style={{ color: "var(--mey-text-muted)" }}>Best</dt>
                <dd className="font-mono">{st.best ?? "—"}</dd>
                <dt style={{ color: "var(--mey-text-muted)" }}>Latest</dt>
                <dd className="font-mono">{st.latest ?? "—"}</dd>
                <dt style={{ color: "var(--mey-text-muted)" }}>Average</dt>
                <dd className="font-mono">{st.avg ?? "—"}</dd>
                <dt style={{ color: "var(--mey-text-muted)" }}>Attempts</dt>
                <dd className="font-mono">
                  {st.attemptsTotal} in {st.sessions} row{st.sessions === 1 ? "" : "s"}
                </dd>
                <dt style={{ color: "var(--mey-text-muted)" }}>Heart rate</dt>
                <dd className="font-mono">
                  {st.heartRates.length
                    ? `${Math.round(st.heartRates.reduce((a, b) => a + b, 0) / st.heartRates.length)} bpm avg`
                    : "not recorded"}
                </dd>
                <dt style={{ color: "var(--mey-text-muted)" }}>Last played</dt>
                <dd className="font-mono">{st.lastPlayedAt ? formatDateShort(st.lastPlayedAt) : "—"}</dd>
              </dl>
            </MeyCard>
          ))}
        </div>
      ) : (
        <MeyCard className="p-6">
          <EmptyNote>
            No scenario history yet. Import an export or log a run and the trends derive
            themselves.
          </EmptyNote>
        </MeyCard>
      )}
    </div>
  );
}
