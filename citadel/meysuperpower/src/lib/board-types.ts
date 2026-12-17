/**
 * Board view types — client-safe shapes shared by the server data
 * fetchers and client components. No server imports live here.
 */

export interface ProfileRow {
  id: string;
  display_name: string;
  role: "student" | "instructor";
  cohort_id: string | null;
  mentor_id: string | null;
}

export interface CourseRow {
  id: string;
  title: string;
  blurb: string;
  level: string;
  instructor_id: string | null;
  sort: number;
}

export interface ModuleRow {
  id: string;
  course_id: string;
  title: string;
  sort: number;
}

export interface LessonRow {
  id: string;
  module_id: string;
  course_id: string;
  title: string;
  summary: string;
  sort: number;
}

export interface StepRow {
  id: string;
  lesson_id: string;
  sort: number;
  kind: string;
  title: string;
  body: string;
}

/** Client-safe exercise shape — answer_data never appears here. */
export interface ExerciseClient {
  id: string;
  lesson_id: string;
  kind: "mcq" | "numeric" | "matching";
  prompt: string;
  prompt_data: Record<string, unknown>;
  hint: string;
  sort: number;
}

export interface LessonProgressRow {
  lesson_id: string;
  course_id: string;
  total_exercises: number;
  correct_exercises: number;
}

export interface SummaryRow {
  user_id: string;
  display_name: string;
  role: "student" | "instructor";
  cohort_id: string | null;
  mentor_id: string | null;
  enrolled_courses: number;
  lessons_done: number;
  courses_done: number;
  certificates: number;
  xp: number;
  rank: string;
}

export interface ReviewRow {
  exercise_id: string;
  due_at: string | null;
  ease: number;
  interval_days: number;
  repetitions: number;
}

export interface CertificateRow {
  id: string;
  course_id: string;
  code: string;
  storage_path: string;
  issued_at: string;
}

export interface EnrolmentRow {
  id: string;
  user_id: string;
  course_id: string;
  cohort_id: string | null;
  enrolled_at: string;
}
