"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import ExerciseCard, { type SubmittedAttempt } from "./ExerciseCard";
import { fetchAndCacheLesson, lessonStore, newAttemptId, submitAttempt, type LessonBundleRow } from "@/lib/offline";
import type { ExerciseClient } from "@/lib/board-types";

interface AttemptFeedback {
  queued?: boolean;
  correct?: boolean;
  score?: number;
  xp_awarded?: number;
  review_due_at?: string | null;
  duplicate?: boolean;
  lesson_complete?: boolean;
  certificate?: { minted?: boolean; code?: string; already?: boolean } | null;
}

/**
 * The study surface: reading steps, then the lesson's exercises graded
 * server-side. The bundle mirrors into IndexedDB on open, so the
 * lesson stays readable offline; offline attempts queue in the outbox
 * and sync exactly once on the client attempt id.
 */
export default function LessonRunner({
  initialBundle,
  unlocked,
  doneExerciseIds,
  nextLesson,
}: {
  initialBundle: LessonBundleRow;
  unlocked: boolean;
  doneExerciseIds: string[];
  nextLesson: { id: string; title: string } | null;
}) {
  const router = useRouter();
  const rows = useMeyStoreRows(lessonStore);
  const [feedback, setFeedback] = useState<Record<string, AttemptFeedback>>({});
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [certCode, setCertCode] = useState<string | null>(null);
  const [lessonComplete, setLessonComplete] = useState(false);

  useEffect(() => {
    void fetchAndCacheLesson(getBrowserClient(), initialBundle.id).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBundle.id]);

  const bundle = rows?.find((r) => r.id === initialBundle.id) ?? initialBundle;
  const { lesson, steps, exercises } = bundle;
  const doneSet = new Set<string>([
    ...doneExerciseIds,
    ...Object.entries(feedback)
      .filter(([, f]) => f.correct)
      .map(([id]) => id),
  ]);
  const allDone = exercises.length > 0 && exercises.every((e) => doneSet.has(e.id));

  async function handleSubmit(exercise: ExerciseClient, attempt: SubmittedAttempt) {
    setBusyIds((s) => new Set(s).add(exercise.id));
    const { queued, result } = await submitAttempt({
      id: newAttemptId(),
      updated_at: new Date().toISOString(),
      exercise_id: exercise.id,
      answer: attempt.answer,
      hints_used: attempt.hints_used,
      time_ms: attempt.time_ms,
      drill: false,
    });
    if (queued) {
      setFeedback((f) => ({ ...f, [exercise.id]: { queued: true } }));
    } else {
      const r = (result ?? {}) as AttemptFeedback;
      setFeedback((f) => ({ ...f, [exercise.id]: { queued: false, ...r } }));
      if (r.lesson_complete) setLessonComplete(true);
      if (r.certificate?.code) setCertCode(r.certificate.code);
    }
    setBusyIds((s) => {
      const next = new Set(s);
      next.delete(exercise.id);
      return next;
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 pb-8 sm:px-6 sm:pt-36">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          Lesson · {steps.length} reading steps · {exercises.length} exercises · mirrored offline
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.7rem,5vw,2.6rem)", lineHeight: 1.1, margin: 0 }}>
          {lesson.title}
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>{lesson.summary}</p>
      </header>

      {!unlocked && (
        <MeyCard>
          <p className="m-0 font-semibold">This lesson opens when the lesson before it is complete.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Sequential progress: finish the exercises above in course order — the academy unlocks each
            lesson in turn, and the server enforces the same rule on every attempt.
          </p>
        </MeyCard>
      )}

      {certCode && (
        <MeyCard>
          <p className="m-0 font-semibold">Course complete — credential minted.</p>
          <p className="mt-1 font-mono text-sm">
            Code <strong>{certCode}</strong> ·{" "}
            <Link href="/certificates" className="underline" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
              view your certificates
            </Link>{" "}
            ·{" "}
            <Link href={`/verify/${certCode}`} className="underline" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
              public verify page
            </Link>
          </p>
        </MeyCard>
      )}

      {steps.map((step) => (
        <MeyCard key={step.id}>
          <div className="flex flex-col gap-2">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.3rem", margin: 0 }}>{step.title}</h2>
            <p className="leading-relaxed">{step.body}</p>
          </div>
        </MeyCard>
      ))}

      <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: "0.5rem 0 0" }}>
        Prove it — graded on the server
      </h2>

      {exercises.map((exercise) => {
        const fb = feedback[exercise.id];
        const done = doneSet.has(exercise.id);
        return (
          <div key={exercise.id} className="flex flex-col gap-3">
            <ExerciseCard
              exercise={exercise}
              disabled={busyIds.has(exercise.id) || !unlocked || done}
              onSubmit={(a) => void handleSubmit(exercise, a)}
            />
            {fb && (
              <MeyCard>
                <div className="flex flex-col items-start gap-1" role="status">
                  {fb.queued ? (
                    <p className="m-0 font-semibold">Saved offline — queued to sync exactly once.</p>
                  ) : fb.duplicate ? (
                    <p className="m-0 font-semibold">Already counted — this exact attempt was graded before.</p>
                  ) : fb.correct ? (
                    <>
                      <p className="m-0 font-semibold">
                        Correct · +{fb.xp_awarded ?? 0} XP
                        {fb.lesson_complete ? " · lesson complete" : ""}
                      </p>
                      <p className="m-0 font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                        next drill{" "}
                        {fb.review_due_at ? new Date(fb.review_due_at).toLocaleDateString("en-GB") : "—"}
                      </p>
                    </>
                  ) : (
                    <p className="m-0 font-semibold">
                      Not yet — the server graded it wrong.
                      <span className="font-normal" style={{ color: "var(--mey-text-muted)" }}>
                        {" "}
                        Read the step again and try once more; this exercise rejoins your drill queue soon.
                      </span>
                    </p>
                  )}
                </div>
              </MeyCard>
            )}
          </div>
        );
      })}

      {(allDone || lessonComplete) && (
        <MeyCard>
          <div className="flex flex-col items-start gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>
              Lesson complete
            </h2>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Every exercise in this lesson is banked correct on the server. The next lesson is unlocked,
              and these exercises rejoin your drill queue on the ladder.
            </p>
            <div className="flex flex-wrap gap-2">
              {nextLesson ? (
                <Link href={`/lessons/${nextLesson.id}`}>
                  <MeyButton>Next lesson: {nextLesson.title}</MeyButton>
                </Link>
              ) : (
                <Link href="/certificates">
                  <MeyButton>Course complete — see your credential</MeyButton>
                </Link>
              )}
              <MeyButton
                variant="outline"
                onClick={() => {
                  router.refresh();
                }}
              >
                Refresh progress
              </MeyButton>
            </div>
          </div>
        </MeyCard>
      )}
    </div>
  );
}
