import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  requireSeat,
  loadCatalogue,
  loadLessonBundle,
  loadLearnerState,
  lessonUnlockStates,
} from "@/lib/server-data";
import LessonRunner from "@/components/LessonRunner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  return { title: "Lesson", robots: { index: false, follow: true } };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client, user } = await requireSeat();
  const bundle = await loadLessonBundle(client, id);
  if (!bundle.lesson) notFound();

  const [catalogue, state] = await Promise.all([
    loadCatalogue(client),
    loadLearnerState(client, user.id),
  ]);
  const states = lessonUnlockStates(catalogue, bundle.lesson.course_id, state.progress);
  const st = states.get(bundle.lesson.id);
  const lessons = catalogue.lessons
    .filter((l) => l.course_id === bundle.lesson!.course_id)
    .sort((a, b) => a.sort - b.sort);
  const idx = lessons.findIndex((l) => l.id === bundle.lesson!.id);
  const nextLesson = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;

  const { data: correctRows } = await client
    .from("meysuperpower_attempts")
    .select("exercise_id")
    .eq("user_id", user.id)
    .eq("lesson_id", bundle.lesson.id)
    .eq("correct", true);
  const doneExerciseIds = [...new Set((correctRows ?? []).map((r) => r.exercise_id as string))];

  return (
    <LessonRunner
      initialBundle={{
        id: bundle.lesson.id,
        updated_at: new Date().toISOString(),
        lesson: bundle.lesson,
        steps: bundle.steps,
        exercises: bundle.exercises,
      }}
      unlocked={st?.unlocked ?? false}
      doneExerciseIds={doneExerciseIds}
      nextLesson={nextLesson ? { id: nextLesson.id, title: nextLesson.title } : null}
    />
  );
}
