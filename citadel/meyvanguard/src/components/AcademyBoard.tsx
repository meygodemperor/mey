"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import type { AcademyData } from "@/lib/board-types";

/**
 * AcademyBoard — the course player: lesson steps (view-tracked),
 * server-graded quizzes (pass ≥70% with every step viewed completes
 * the module; answers never leave the server), sequential unlock,
 * spaced revisit queue (1/3/7/16d), track certificate at 100%, and
 * the mentor panel. Signed-out (landing) shows the seeded demo
 * hero's path read-only with the seat path.
 */
export default function AcademyBoard({ data, initialModuleN }: { data: AcademyData; initialModuleN?: string }) {
  const router = useRouter();
  const [openN, setOpenN] = useState<string | null>(() => {
    if (initialModuleN) return initialModuleN;
    const due = data.reviewsDue[0];
    if (due) return due.n;
    const active = data.modules.find((m) => m.state === "active" || m.state === "todo");
    return active?.n ?? data.modules[0]?.n ?? null;
  });
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ n: string; pct: number; passed: boolean; certificateCode?: string | null } | null>(null);

  async function post(body: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    const res = await fetch("/api/academy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "Progress didn't save — try again.");
    return json;
  }

  async function viewStep(moduleN: string, step: number) {
    setBusyKey(`${moduleN}:${step}`);
    setError(null);
    try {
      await post({ moduleN, action: "view-step", step });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't mark that step viewed.");
    } finally {
      setBusyKey(null);
      router.refresh();
    }
  }

  async function submitQuiz(moduleN: string) {
    setBusyKey(`${moduleN}:quiz`);
    setError(null);
    try {
      const json = await post({ moduleN, action: "quiz", answers });
      setResult({
        n: moduleN,
        pct: Number(json?.pct ?? 0),
        passed: !!json?.passed,
        certificateCode: (json?.certificateCode as string | null) ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The quiz didn't grade — try again.");
    } finally {
      setBusyKey(null);
      router.refresh();
    }
  }

  const accent = "var(--dir-accent, #ffe600)";

  return (
    <div data-academy-board>
      <MeyCard className="mb-3 p-4 text-left sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }}>
            Track progress{data.subjectName ? ` — ${data.subjectName}` : ""}
          </p>
          <p className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>{data.trackPct}% · {data.certificates.length} certificate{data.certificates.length === 1 ? "" : "s"}</p>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--mey-text) 14%, transparent)" }} role="progressbar" aria-valuenow={data.trackPct} aria-valuemin={0} aria-valuemax={100} aria-label={`Track ${data.trackPct}% complete`}>
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${data.trackPct}%`, background: accent }} />
        </div>
        {data.reviewsDue.length > 0 && (
          <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            <strong style={{ color: "var(--mey-text)" }}>Revisit due:</strong>{" "}
            {data.reviewsDue.map((r, i) => (
              <span key={r.n}>
                {i > 0 ? " · " : ""}
                <button type="button" onClick={() => setOpenN(r.n)} className="underline underline-offset-4" style={{ color: accent }}>{r.title}</button>
              </span>
            ))}
          </p>
        )}
      </MeyCard>

      <div className="grid gap-3">
        {data.modules.map((m) => {
          const open = openN === m.n;
          const allViewed = m.totalSteps === 0 || m.viewedCount >= m.totalSteps;
          return (
            <MeyCard key={m.id} className="p-4 text-left sm:p-5">
              <div className="flex items-center gap-4 sm:gap-5">
                <span className="w-6 shrink-0 font-mono text-sm" style={{ color: accent }} aria-hidden>{m.n}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                    <h3 className="text-sm font-semibold sm:text-base" style={{ color: "var(--mey-text)" }}>{m.title}</h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>{m.minutes} min</span>
                    {m.reviewDue && (
                      <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold" style={{ background: "rgba(255,210,61,.18)", color: "#b8860b" }}>
                        Revisit due
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>{m.body}</p>
                  <div className="mt-3 h-1 overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--mey-text) 14%, transparent)" }} role="progressbar" aria-valuenow={m.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.title}: ${m.pct}% complete`}>
                    <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${m.pct}%`, background: accent }} />
                  </div>
                  <p className="mt-1.5 font-mono text-[10px]" style={{ color: "var(--mey-text-muted)" }}>
                    {m.viewedCount}/{m.totalSteps} steps · quiz best {m.quizBest}%{m.quizAttempts ? ` · ${m.quizAttempts} attempt${m.quizAttempts === 1 ? "" : "s"}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>{m.unlock}</span>
                  {m.state === "locked" ? (
                    <span className="rounded-full border px-4 py-1.5 text-xs font-semibold" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }} aria-disabled>Locked</span>
                  ) : (
                    <button type="button" onClick={() => setOpenN(open ? null : m.n)} aria-expanded={open}
                      className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                      style={m.state === "done" ? { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text)", background: "transparent" } : { background: accent, color: "#140309" }}>
                      {open ? "Close" : m.state === "done" ? "Revisit" : m.state === "active" ? "Continue" : "Start"}
                    </button>
                  )}
                </div>
              </div>

              {open && m.state !== "locked" && (
                <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
                  <ol className="grid gap-3">
                    {m.steps.map((s) => (
                      <li key={s.sortOrder} className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }}>
                            <span className="font-mono text-[11px]" style={{ color: accent }}>{s.sortOrder}. </span>{s.title}
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{s.body}</p>
                        </div>
                        {data.signedIn ? (
                          <button type="button" disabled={busyKey === `${m.n}:${s.sortOrder}` || s.viewed}
                            onClick={() => void viewStep(m.n, s.sortOrder)}
                            className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-70"
                            style={s.viewed
                              ? { borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }
                              : { borderColor: accent, color: "var(--mey-text)" }}>
                            {s.viewed ? "Viewed ✓" : busyKey === `${m.n}:${s.sortOrder}` ? "…" : "Mark viewed"}
                          </button>
                        ) : (
                          <Link href="/login?next=/academy" className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                            {s.viewed ? "Viewed ✓" : "Sign in"}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ol>

                  <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>
                      Quiz — graded on the server · pass 70%
                    </p>
                    {m.questions.map((q) => (
                      <fieldset key={q.id} className="mt-3">
                        <legend className="text-sm font-medium" style={{ color: "var(--mey-text)" }}>{q.sortOrder}. {q.prompt}</legend>
                        <div className="mt-1.5 grid gap-1">
                          {q.choices.map((choice, idx) => (
                            <label key={idx} className="flex cursor-pointer items-center gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                              <input type="radio" name={`quiz-${m.n}-${q.id}`} checked={answers[q.id] === idx} disabled={!data.signedIn}
                                onChange={() => setAnswers({ ...answers, [q.id]: idx })} />
                              {choice}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                    {result?.n === m.n && (
                      <p className="mt-3 text-sm font-semibold" role="status" style={{ color: result.passed ? "#16a34a" : "var(--mey-danger)" }}>
                        {result.passed
                          ? `Passed at ${result.pct}% — ${m.state === "done" ? "revisit banked, next review scheduled." : "module complete."}${result.certificateCode ? ` Certificate ${result.certificateCode} minted below.` : ""}`
                          : `Not yet — ${result.pct}%. Retry is free; the attempts are recorded.`}
                      </p>
                    )}
                    {data.signedIn ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <MeyButton type="button" size="sm" disabled={busyKey === `${m.n}:quiz` || !allViewed}
                          onClick={() => void submitQuiz(m.n)}>
                          {busyKey === `${m.n}:quiz` ? "Grading…" : m.state === "done" ? "Submit revisit" : "Submit quiz"}
                        </MeyButton>
                        {!allViewed && (
                          <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>View every step to unlock the quiz.</span>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                        <Link href="/login?next=/academy" className="underline underline-offset-4">Take a seat</Link> to take the quiz for real.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </MeyCard>
          );
        })}
      </div>

      {data.certificates.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.certificates.map((c) => (
            <MeyCard key={c.code} className="p-4 text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>Oath Sealed</p>
              <p className="mt-1 text-sm font-semibold" style={{ color: "var(--mey-text)" }}>{c.code}</p>
              <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                {c.track} · issued {new Date(c.issuedAt).toLocaleDateString("en-ZA")}
              </p>
              <div className="mt-2 flex gap-3 text-xs">
                {c.fileUrl && (
                  <a href={c.fileUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4" style={{ color: "var(--mey-text)" }}>Certificate file</a>
                )}
                <Link href={`/verify?code=${encodeURIComponent(c.code)}`} className="underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Verify</Link>
              </div>
            </MeyCard>
          ))}
        </div>
      )}

      {data.mentorPanel && data.mentorPanel.length > 0 && (
        <MeyCard className="mt-4 p-4 text-left sm:p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Mentor watch · cohort progress</p>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {data.mentorPanel.map((row, i) => (
              <li key={i} style={{ color: "var(--mey-text-muted)" }}>
                <strong style={{ color: "var(--mey-text)" }}>{row.heroName}</strong> — {row.moduleTitle} · {row.kind} · {row.whenLabel}
              </li>
            ))}
          </ul>
        </MeyCard>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>
      )}
      {!data.signedIn && (
        <p className="mt-3 text-center text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Board shows {data.subjectName ?? "the demo hero"}&apos;s path.{" "}
          <Link href="/login?next=/academy" className="underline underline-offset-4">Take a seat</Link> to start your own.
        </p>
      )}
    </div>
  );
}
