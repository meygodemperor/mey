"use client";

import { useState } from "react";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import ExerciseCard, { type SubmittedAttempt } from "./ExerciseCard";
import { newAttemptId, submitAttempt, type ExerciseClient } from "@/lib/offline";

interface Feedback {
  queued?: boolean;
  correct?: boolean;
  flagged?: boolean;
  flag_reason?: string | null;
  xp_awarded?: number;
  mastery_score?: number | null;
  mastered?: boolean;
  review_due_at?: string | null;
  duplicate?: boolean;
  certificate?: { minted?: boolean; code?: string; already?: boolean } | null;
}

/**
 * One-exercise-at-a-time session. Online attempts are graded by the
 * server immediately; offline attempts queue in the outbox and the
 * session continues (grading arrives on sync).
 */
export default function PracticeSession({
  exercises,
  title,
  doneHref,
  doneLabel,
}: {
  exercises: ExerciseClient[];
  title: string;
  doneHref: string;
  doneLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [certCode, setCertCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const exercise = exercises[index];
  const isLast = index >= exercises.length - 1;
  const done = !exercise;

  async function handleSubmit(attempt: SubmittedAttempt) {
    if (!exercise) return;
    setBusy(true);
    const clientId = newAttemptId();
    const { queued, result } = await submitAttempt({
      id: clientId,
      updated_at: new Date().toISOString(),
      exercise_id: exercise.id,
      skill_id: exercise.skill_id,
      answer: attempt.answer,
      hints_used: attempt.hints_used,
      time_ms: attempt.time_ms,
    });
    if (queued) {
      setFeedback({ queued: true });
    } else {
      const r = (result ?? {}) as unknown as Feedback;
      setFeedback({ queued: false, ...r });
      if (r.correct) setCorrectCount((c) => c + 1);
      if (r.certificate?.code) setCertCode(r.certificate.code);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          Exercise session
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.6rem,4vw,2.3rem)", lineHeight: 1.1, margin: 0 }}>
          {title}
        </h1>
        {!done && (
          <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
            exercise <strong style={{ color: "var(--mey-text)" }}>{index + 1}</strong> of{" "}
            <strong style={{ color: "var(--mey-text)" }}>{exercises.length}</strong> · correct so far{" "}
            <strong style={{ color: "var(--mey-text)" }}>{correctCount}/{index + (feedback ? 1 : 0)}</strong>
          </p>
        )}
      </header>

      {certCode && (
        <MeyCard>
          <p className="font-semibold">Course complete — certificate minted.</p>
          <p className="font-mono text-sm">
            Code <strong>{certCode}</strong> ·{" "}
            <Link href="/certificates" className="underline" style={{ color: "var(--mey-accent)" }}>
              view your certificates
            </Link>
          </p>
        </MeyCard>
      )}

      {done ? (
        <MeyCard>
          <div className="flex flex-col items-start gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>Session complete</h2>
            <p style={{ color: "var(--mey-text-muted)" }}>
              {correctCount} correct of {exercises.length}. Mastery and review dates were updated on the server;
              anything queued offline syncs exactly once when you reconnect.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href={doneHref}>
                <MeyButton>{doneLabel}</MeyButton>
              </Link>
              <Link href="/reviews">
                <MeyButton variant="outline">Reviews due</MeyButton>
              </Link>
            </div>
          </div>
        </MeyCard>
      ) : (
        <>
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            disabled={busy || feedback !== null}
            onSubmit={(a) => void handleSubmit(a)}
          />
          {feedback && (
            <MeyCard>
              <div className="flex flex-col items-start gap-2" role="status">
                {feedback.queued ? (
                  <>
                    <p className="font-semibold">Saved offline — queued to sync.</p>
                    <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      Your attempt is in the outbox with its client id. When the connection returns it syncs
                      exactly once; retrying never double-counts.
                    </p>
                  </>
                ) : feedback.duplicate ? (
                  <p className="font-semibold">Already counted — this exact attempt was graded before.</p>
                ) : feedback.correct ? (
                  <>
                    <p className="font-semibold">
                      Correct{feedback.flagged ? " (flagged: " + String(feedback.flag_reason ?? "integrity signal") + ")" : ""} · +
                      {feedback.xp_awarded ?? 0} XP
                    </p>
                    <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      mastery {feedback.mastery_score != null ? Math.round(Number(feedback.mastery_score) * 100) : "—"}%
                      {feedback.mastered ? " · mastered ✓" : ""} · next review{" "}
                      {feedback.review_due_at ? new Date(feedback.review_due_at).toLocaleDateString("en-GB") : "—"}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">Not yet — the server graded it wrong.</p>
                    <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      +{feedback.xp_awarded ?? 0} XP for trying · mastery{" "}
                      {feedback.mastery_score != null ? Math.round(Number(feedback.mastery_score) * 100) : "—"}% ·
                      this skill comes back sooner (next review{" "}
                      {feedback.review_due_at ? new Date(feedback.review_due_at).toLocaleDateString("en-GB") : "—"})
                    </p>
                  </>
                )}
                <MeyButton
                  onClick={() => {
                    setFeedback(null);
                    setIndex((i) => i + 1);
                  }}
                >
                  {isLast ? "Finish session" : "Next exercise"}
                </MeyButton>
              </div>
            </MeyCard>
          )}
        </>
      )}
    </div>
  );
}
