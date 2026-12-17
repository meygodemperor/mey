"use client";

import { useState } from "react";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import ExerciseCard, { type SubmittedAttempt } from "./ExerciseCard";
import { newAttemptId, submitAttempt } from "@/lib/offline";
import type { ExerciseClient } from "@/lib/board-types";

interface Feedback {
  queued?: boolean;
  correct?: boolean;
  score?: number;
  xp_awarded?: number;
  review_due_at?: string | null;
  interval_days?: number;
  duplicate?: boolean;
}

/**
 * Spaced-revisit drills: the due queue, one exercise at a time.
 * Every answer is graded server-side with drill=true; correct answers
 * climb the ladder (1, 3, 7, 16, 35 days), a miss revisits in minutes.
 */
export default function DrillSession({
  exercises,
  doneHref,
}: {
  exercises: ExerciseClient[];
  doneHref: string;
}) {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const exercise = exercises[index];
  const isLast = index >= exercises.length - 1;
  const done = !exercise;

  async function handleSubmit(attempt: SubmittedAttempt) {
    if (!exercise) return;
    setBusy(true);
    const { queued, result } = await submitAttempt({
      id: newAttemptId(),
      updated_at: new Date().toISOString(),
      exercise_id: exercise.id,
      answer: attempt.answer,
      hints_used: attempt.hints_used,
      time_ms: attempt.time_ms,
      drill: true,
    });
    if (queued) {
      setFeedback({ queued: true });
    } else {
      const r = (result ?? {}) as Feedback;
      setFeedback({ queued: false, ...r });
      if (r.correct) setCorrectCount((c) => c + 1);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 pb-8 sm:px-6 sm:pt-36">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          Drill session · spaced revisits
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.6rem,4vw,2.3rem)", lineHeight: 1.1, margin: 0 }}>
          Due drills
        </h1>
        {!done && (
          <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
            drill <strong style={{ color: "var(--mey-text)" }}>{index + 1}</strong> of{" "}
            <strong style={{ color: "var(--mey-text)" }}>{exercises.length}</strong> · correct so far{" "}
            <strong style={{ color: "var(--mey-text)" }}>{correctCount}/{index + (feedback ? 1 : 0)}</strong>
          </p>
        )}
      </header>

      {done ? (
        <MeyCard>
          <div className="flex flex-col items-start gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>Queue clear</h2>
            <p style={{ color: "var(--mey-text-muted)" }}>
              {correctCount} correct of {exercises.length}. The ladder has moved every drill on the
              server; anything queued offline syncs exactly once when you reconnect.
            </p>
            <Link href={doneHref}>
              <MeyButton>Back to my learning</MeyButton>
            </Link>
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
                  <p className="m-0 font-semibold">Saved offline — queued to sync exactly once.</p>
                ) : feedback.duplicate ? (
                  <p className="m-0 font-semibold">Already counted — this exact attempt was graded before.</p>
                ) : feedback.correct ? (
                  <>
                    <p className="m-0 font-semibold">
                      Correct · +{feedback.xp_awarded ?? 0} XP
                    </p>
                    <p className="m-0 font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      next revisit in {feedback.interval_days ?? "—"} day(s)
                      {feedback.review_due_at
                        ? ` (${new Date(feedback.review_due_at).toLocaleDateString("en-GB")})`
                        : ""}
                    </p>
                  </>
                ) : (
                  <p className="m-0 font-semibold">
                    Missed — this drill revisits in minutes, not days.
                  </p>
                )}
                <MeyButton
                  onClick={() => {
                    setFeedback(null);
                    setIndex((i) => i + 1);
                  }}
                >
                  {isLast ? "Finish drills" : "Next drill"}
                </MeyButton>
              </div>
            </MeyCard>
          )}
        </>
      )}
    </div>
  );
}
