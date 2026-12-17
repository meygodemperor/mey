import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { loadSummary } from "@/lib/server-data";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Laboratory",
  description: "The MeySingularity laboratory bench — pick a seat, read the instruments.",
  alternates: { canonical: "/dashboard" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

/**
 * Laboratory — the mandala selector page (the seat ritual) and the
 * lab's instrument panel. Counts and the latest eval trend derive
 * from attributed rows at request time.
 */
export default async function DashboardPage() {
  const s = await loadSummary();
  const benches = [
    { label: "Experiments", value: s.experiments, note: `${formatNumber(s.runs)} appended runs` },
    { label: "Eval sets", value: s.evalSets, note: `${formatNumber(s.scores)} researcher-scored rounds` },
    { label: "Journal turns", value: s.journalTurns, note: "recorded or imported by researchers" },
    { label: "Charter documents", value: s.charterDocs, note: s.currentCharter ? `current: ${s.currentCharter.title}` : "no charter yet" },
    { label: "Published findings", value: s.findingsPublished, note: "readable by anyone" },
  ];
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <LabMandalaTabs />
      <MeyPageHeader
        eye="wheel"
        kicker="Wheel · Laboratory"
        title="The laboratory bench."
        description={
          <p>
            Pick a seat in the mandala — or work from the instruments below. The wheel eye is the
            laboratory itself; every other bench hangs off it.
          </p>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {benches.map((b) => (
          <MeyCard key={b.label}>
            <p className="font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
              {b.label}
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{formatNumber(b.value)}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{b.note}</p>
          </MeyCard>
        ))}
        <MeyCard>
          <p className="font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Latest eval trend
          </p>
          {s.latestTrend.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No scores yet — the first attributed round starts the trend.</p>
          ) : (
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-lg tabular-nums">
              {s.latestTrend.map((r, i) => (
                <span key={r.round}>
                  <span style={{ color: i === s.latestTrend.length - 1 ? "var(--mey-accent)" : undefined }}>
                    R{r.round} {r.mean.toFixed(2)}
                  </span>
                  {i < s.latestTrend.length - 1 ? <span aria-hidden="true" style={{ color: "var(--mey-text-muted)" }}> → </span> : null}
                </span>
              ))}
            </p>
          )}
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Derived from researcher-attributed scores; never generated.
          </p>
        </MeyCard>
      </div>

      <MeyCard>
        <h2 className="font-bold">Reading the instruments</h2>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          <li>Experiments move hypothesis → protocol → appended runs → result. Runs cannot be edited after the fact.</li>
          <li>Evaluations are rubric-scored by a named researcher each round; the trend line is arithmetic over those rows.</li>
          <li>Journal turns are researcher-recorded evidence about the Mey concept, tagged by charter virtue.</li>
          <li>Charter revisions append-only: the current version is simply the highest number.</li>
        </ul>
      </MeyCard>
    </main>
  );
}
