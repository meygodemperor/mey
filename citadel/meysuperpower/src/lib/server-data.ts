/**
 * Server-side reads for Server Components — session client, RLS applies.
 * Mutations never happen here; they go through /api route handlers.
 */
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type {
  CourseRow,
  ExerciseClient,
  LessonProgressRow,
  LessonRow,
  ModuleRow,
  ProfileRow,
  ReviewRow,
  StepRow,
  SummaryRow,
} from "./board-types";

export async function requireSeat(): Promise<{
  client: SupabaseClient;
  user: User;
  profile: ProfileRow;
}> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect("/login?next=/dashboard");
  const { data: profile } = await client
    .from("meysuperpower_profiles")
    .select("id,display_name,role,cohort_id,mentor_id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profile) redirect("/login?next=/dashboard");
  return { client, user: data.user, profile: profile as ProfileRow };
}

/** Signed-in user if there is one, else null (public catalogue pages). */
export async function optionalSeat(): Promise<{
  client: SupabaseClient;
  user: User | null;
  profile: ProfileRow | null;
}> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return { client, user: null, profile: null };
  const { data: profile } = await client
    .from("meysuperpower_profiles")
    .select("id,display_name,role,cohort_id,mentor_id")
    .eq("id", data.user.id)
    .maybeSingle();
  return { client, user: data.user, profile: (profile as ProfileRow | null) ?? null };
}

export interface Catalogue {
  courses: CourseRow[];
  modules: ModuleRow[];
  lessons: LessonRow[];
}

export async function loadCatalogue(client: SupabaseClient): Promise<Catalogue> {
  const [courses, modules, lessons] = await Promise.all([
    client.from("meysuperpower_courses").select("*").order("sort"),
    client.from("meysuperpower_modules").select("*").order("sort"),
    client.from("meysuperpower_lessons").select("*").order("sort"),
  ]);
  return {
    courses: (courses.data ?? []) as CourseRow[],
    modules: (modules.data ?? []) as ModuleRow[],
    lessons: (lessons.data ?? []) as LessonRow[],
  };
}

export async function loadLessonBundle(
  client: SupabaseClient,
  lessonId: string,
): Promise<{
  lesson: LessonRow | null;
  steps: StepRow[];
  exercises: ExerciseClient[];
}> {
  const [lessonRes, stepsRes, exRes] = await Promise.all([
    client.from("meysuperpower_lessons").select("*").eq("id", lessonId).maybeSingle(),
    client.from("meysuperpower_lesson_steps").select("*").eq("lesson_id", lessonId).order("sort"),
    client
      .from("meysuperpower_exercises")
      .select("id,lesson_id,kind,prompt,prompt_data,hint,sort")
      .eq("lesson_id", lessonId)
      .order("sort"),
  ]);
  return {
    lesson: (lessonRes.data as LessonRow | null) ?? null,
    steps: (stepsRes.data ?? []) as StepRow[],
    exercises: (exRes.data ?? []) as ExerciseClient[],
  };
}

export interface LearnerState {
  summary: SummaryRow | null;
  progress: Map<string, LessonProgressRow>;
  dueReviews: (ReviewRow & { exercise: ExerciseClient })[];
  enrolledCourseIds: string[];
}

export async function loadLearnerState(
  client: SupabaseClient,
  userId: string,
): Promise<LearnerState> {
  const [summaryRes, progressRes, reviewsRes, enrolRes] = await Promise.all([
    client.from("meysuperpower_user_summary").select("*").eq("user_id", userId).maybeSingle(),
    client.from("meysuperpower_lesson_progress").select("*").eq("user_id", userId),
    client
      .from("meysuperpower_reviews")
      .select("exercise_id,due_at,ease,interval_days,repetitions")
      .eq("user_id", userId)
      .order("due_at", { ascending: true, nullsFirst: false }),
    client.from("meysuperpower_enrolments").select("course_id").eq("user_id", userId),
  ]);
  const progress = new Map<string, LessonProgressRow>();
  for (const row of progressRes.data ?? []) {
    const r = row as LessonProgressRow;
    progress.set(r.lesson_id, r);
  }
  const now = Date.now();
  const dueRows = ((reviewsRes.data ?? []) as ReviewRow[]).filter(
    (r) => r.due_at && new Date(r.due_at).getTime() <= now,
  );
  let dueReviews: LearnerState["dueReviews"] = [];
  if (dueRows.length > 0) {
    const ids = dueRows.map((r) => r.exercise_id);
    const { data: exData } = await client
      .from("meysuperpower_exercises")
      .select("id,lesson_id,kind,prompt,prompt_data,hint,sort")
      .in("id", ids);
    const byId = new Map<string, ExerciseClient>();
    for (const e of exData ?? []) byId.set(e.id as string, e as ExerciseClient);
    dueReviews = dueRows
      .map((r) => ({ ...r, exercise: byId.get(r.exercise_id)! }))
      .filter((r) => r.exercise);
  }
  return {
    summary: (summaryRes.data as SummaryRow | null) ?? null,
    progress,
    dueReviews,
    enrolledCourseIds: (enrolRes.data ?? []).map((e) => e.course_id as string),
  };
}

/**
 * Sequential unlock state for a course's lessons, in course order:
 * a lesson is open when it is complete, or every earlier lesson in
 * the course is complete.
 */
export function lessonUnlockStates(
  catalogue: Catalogue,
  courseId: string,
  progress: Map<string, LessonProgressRow>,
): Map<string, { complete: boolean; unlocked: boolean }> {
  const lessons = catalogue.lessons
    .filter((l) => l.course_id === courseId)
    .sort((a, b) => a.sort - b.sort);
  const states = new Map<string, { complete: boolean; unlocked: boolean }>();
  let earlierAllComplete = true;
  for (const lesson of lessons) {
    const p = progress.get(lesson.id);
    const complete = !!p && p.total_exercises > 0 && p.correct_exercises >= p.total_exercises;
    states.set(lesson.id, { complete, unlocked: complete || earlierAllComplete });
    if (!complete) earlierAllComplete = false;
  }
  return states;
}
