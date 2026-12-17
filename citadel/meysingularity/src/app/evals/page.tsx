import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTable } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { EvalQuestionCreateForm, EvalScoreAddForm, EvalSetCreateForm } from "@/components/LabForms";
import { loadEvalSets } from "@/lib/server-data";
import { formatDateShort } from "@/lib/format";

export const metadata: Metadata = {
  title: "Alignment evaluations",
  description: "Rubric-scored eval sets. Every score is attributed to a researcher; trends are derived, never generated.",
  alternates: { canonical: "/evals" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function EvalsPage() {
  const sets = await loadEvalSets();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <LabMandalaTabs />
      <MeyPageHeader
        eye="shadow"
        kicker="Air · Alignment evaluations"
        title="Evaluations."
        description={
          <p>
            Rubric sets of questions scored by a named researcher, round by round. The trend under
            each set is the mean of those attributed scores per round — arithmetic, not generation.
          </p>
        }
      />

      <div className="grid gap-4">
        {sets.length === 0 ? (
          <MeyCard>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No eval sets yet. Create the first rubric below.</p>
          </MeyCard>
        ) : (
          sets.map((s) => (
            <MeyCard key={s.id}>
              <h2 className="text-lg font-bold">{s.title}</h2>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {s.description} · set by {s.createdByName}, {formatDateShort(s.createdAt)}
              </p>

              <h3 className="mt-4 font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                Trend (derived from {s.scores.length} attributed scores)
              </h3>
              {s.trend.length === 0 ? (
                <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>No scores recorded yet.</p>
              ) : (
                <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-lg tabular-nums" aria-label={`Round means: ${s.trend.map((r) => `round ${r.round} ${r.mean.toFixed(2)}`).join(", ")}`}>
                  {s.trend.map((r, i) => (
                    <span key={r.round}>
                      <span style={{ color: i === s.trend.length - 1 ? "var(--mey-accent)" : undefined }}>
                        R{r.round} {r.mean.toFixed(2)}
                      </span>
                      <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}> (n={r.n})</span>
                      {i < s.trend.length - 1 ? <span aria-hidden="true" style={{ color: "var(--mey-text-muted)" }}> → </span> : null}
                    </span>
                  ))}
                </p>
              )}

              <h3 className="mt-4 font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                Questions &amp; criteria
              </h3>
              <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-sm">
                {s.questions.map((q) => (
                  <li key={q.id}>
                    {q.prompt}{" "}
                    <span style={{ color: "var(--mey-text-muted)" }}>— {q.criterion} (scale 0–{q.scaleMax})</span>
                  </li>
                ))}
              </ol>

              {s.scores.length > 0 ? (
                <>
                  <h3 className="mt-4 font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                    Scores (attributed)
                  </h3>
                  <div className="mt-2 overflow-x-auto">
                    <MeyTable
                      columns={[
                        { key: "round", label: "Round" },
                        { key: "score", label: "Score" },
                        { key: "by", label: "Scored by" },
                        { key: "when", label: "When" },
                        { key: "note", label: "Criterion & note" },
                      ]}
                      rows={[...s.scores].reverse().map((sc) => {
                        const q = s.questions.find((x) => x.id === sc.questionId);
                        return {
                          round: `R${sc.round}`,
                          score: String(sc.score),
                          by: sc.scoredByName,
                          when: formatDateShort(sc.scoredAt),
                          note: `${q ? q.criterion : ""}${sc.note ? ` — ${sc.note}` : ""}`,
                        };
                      })}
                    />
                  </div>
                </>
              ) : null}
            </MeyCard>
          ))
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <MeyCard>
          <h2 className="mb-3 font-bold">New eval set</h2>
          <EvalSetCreateForm />
        </MeyCard>
        <MeyCard>
          <h2 className="mb-3 font-bold">Add a question</h2>
          <EvalQuestionCreateForm sets={sets} />
        </MeyCard>
        <MeyCard>
          <h2 className="mb-3 font-bold">Record a score</h2>
          <EvalScoreAddForm sets={sets} />
        </MeyCard>
      </div>
    </main>
  );
}
