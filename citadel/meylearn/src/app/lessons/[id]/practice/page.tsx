"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { MeyCard } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import PracticeSession from "@/components/PracticeSession";
import { fetchAndCacheLesson, lessonStore, type ExerciseClient } from "@/lib/offline";

export default function LessonPracticePage() {
  const params = useParams<{ id: string }>();
  const lessonId = params.id;
  const rows = useMeyStoreRows(lessonStore);
  const [exercises, setExercises] = useState<ExerciseClient[] | null>(null);
  const [title, setTitle] = useState("Lesson practice");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const cached = rows?.find((r) => r.id === lessonId);
      if (cached) {
        if (live) {
          setExercises(cached.exercises);
          setTitle(cached.lesson.title);
        }
        return;
      }
      try {
        const bundle = await fetchAndCacheLesson(getBrowserClient(), lessonId);
        if (!live) return;
        if (bundle) {
          setExercises(bundle.exercises);
          setTitle(bundle.lesson.title);
        } else setFailed(true);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
    // rows intentionally excluded: first mirror hit or network fetch wins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  if (failed) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <MeyCard>
          <p style={{ color: "var(--mey-text-muted)" }}>
            Exercises for this lesson are not cached and could not be fetched. Open the lesson while online
            once — it caches to IndexedDB for offline practice.
          </p>
        </MeyCard>
      </div>
    );
  }
  if (!exercises) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <MeyCard>
          <p style={{ color: "var(--mey-text-muted)" }}>Loading exercises…</p>
        </MeyCard>
      </div>
    );
  }
  return (
    <PracticeSession
      exercises={exercises}
      title={title}
      doneHref={`/lessons/${lessonId}`}
      doneLabel="Back to lesson"
    />
  );
}
