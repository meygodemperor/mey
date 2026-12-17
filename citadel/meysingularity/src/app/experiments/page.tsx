import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { ExperimentCreateForm, RunAddForm } from "@/components/LabForms";
import { loadExperiments } from "@/lib/server-data";
import { formatDateShort } from "@/lib/format";

export const metadata: Metadata = {
  title: "Experiment log",
  description: "Hypothesis → protocol → appended runs → result. Runs are append-only evidence.",
  alternates: { canonical: "/experiments" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function ExperimentsPage() {
  const experiments = await loadExperiments();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <LabMandalaTabs />
      <MeyPageHeader
        eye="lightning"
        kicker="Fire · Experiment log"
        title="Experiments."
        description={
          <p>
            Each experiment is a hypothesis with a protocol. Runs append evidence — a run, once
            recorded, is never edited or deleted.
          </p>
        }
      />

      <div className="grid gap-4">
        {experiments.length === 0 ? (
          <MeyCard>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No experiments yet. Open the first one below.
            </p>
          </MeyCard>
        ) : (
          experiments.map((x) => (
            <MeyCard key={x.id}>
              <div className="flex flex-wrap items-center gap-2">
                <MeyTag>{x.status}</MeyTag>
                <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  opened by {x.createdByName} · {formatDateShort(x.createdAt)}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold">{x.title}</h2>
              <p className="mt-1 text-sm leading-relaxed">
                <span className="font-mono text-[0.72rem] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent)" }}>Hypothesis </span>
                {x.hypothesis}
              </p>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
                <span className="font-mono text-[0.72rem] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent)" }}>Protocol </span>
                {x.protocol}
              </p>
              <h3 className="mt-4 font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                Runs ({x.runs.length})
              </h3>
              {x.runs.length === 0 ? (
                <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>No runs recorded yet.</p>
              ) : (
                <ol className="mt-2 grid gap-2">
                  {x.runs.map((r, i) => (
                    <li key={r.id} className="border-l-2 pl-3" style={{ borderColor: "var(--mey-line-strong)" }}>
                      <p className="text-sm font-semibold">
                        Run {i + 1}
                        {r.outcome ? (
                          <span style={{ color: "var(--mey-accent)" }}> · {r.outcome}</span>
                        ) : null}
                        <span className="font-normal" style={{ color: "var(--mey-text-muted)" }}>
                          {" "}— {r.recordedByName}, {formatDateShort(r.recordedAt)}
                        </span>
                      </p>
                      {r.runNote ? <p className="text-sm">{r.runNote}</p> : null}
                      {r.result ? <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{r.result}</p> : null}
                    </li>
                  ))}
                </ol>
              )}
            </MeyCard>
          ))
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard>
          <h2 className="mb-3 font-bold">Open an experiment</h2>
          <ExperimentCreateForm />
        </MeyCard>
        <MeyCard>
          <h2 className="mb-3 font-bold">Append a run</h2>
          <RunAddForm experiments={experiments} />
        </MeyCard>
      </div>
    </main>
  );
}
