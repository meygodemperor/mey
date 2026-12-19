import { MeyCard, MeyTable } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { PracticeTabs } from "@/components/SeatTabs";
import { Eyebrow, EmptyNote } from "@/components/BoardBits";
import PracticeLogForm from "@/components/PracticeLogForm";
import { scenarioTitle } from "@/lib/matrix";
import { formatDateShort } from "@/lib/format";

export const metadata = { title: "Practice log — MeyMatrix" };

export default async function PracticeLogPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const recent = [...board.sessions].slice(-12).reverse();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <PracticeTabs />
      <section>
        <Eyebrow>Abyss seat · log shelf</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Log the run</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          By hand, at the debrief tablet, or offline in a Faraday cage of your own making —
          queued runs sync exactly once. Repeat attempts are the point: log the bad ones too.
        </p>
      </section>

      <PracticeLogForm scenarios={board.catalogue.scenarios} />

      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-bold uppercase">Run history</h2>
        {recent.length ? (
          <div className="mt-3">
            <MeyTable
              caption="Recent practice runs, newest first"
              columns={[
                { key: "when", label: "When" },
                { key: "scenario", label: "Scenario" },
                { key: "score", label: "Score" },
                { key: "attempts", label: "Attempts" },
                { key: "heart", label: "Heart rate" },
                { key: "source", label: "Source" },
              ]}
              rows={recent.map((s) => ({
                when: formatDateShort(s.played_at),
                scenario: scenarioTitle(board.catalogue, s.scenario_slug),
                score: s.score !== null ? String(Math.round(s.score)) : "unscored",
                attempts: `×${s.attempts}`,
                heart: s.heart_rate_avg ? `${s.heart_rate_avg}${s.heart_rate_max ? ` / ${s.heart_rate_max} max` : ""} bpm` : "—",
                source: s.source,
              }))}
            />
          </div>
        ) : (
          <div className="mt-2">
            <EmptyNote>No runs on record yet. The first log starts the trend line.</EmptyNote>
          </div>
        )}
      </MeyCard>
    </div>
  );
}
