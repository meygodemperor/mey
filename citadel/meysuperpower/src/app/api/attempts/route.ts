import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import { mintCertificateIfComplete } from "@/lib/server-cert";
import { rankTierFor } from "@/lib/ranks";

/**
 * POST /api/attempts — the only door for attempt mutations.
 * The session identifies the learner; enrolment and sequence are
 * checked here; the service client then calls the grading RPC, which
 * grades server-side and climbs the drill ladder. client_attempt_id
 * makes retries (e.g. offline outbox flush) idempotent: the RPC
 * returns the stored result for duplicates.
 */
export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data } = await session.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const clientAttemptId = String(body.client_attempt_id ?? "");
  const exerciseId = String(body.exercise_id ?? "");
  const answer = (body.answer ?? {}) as Record<string, unknown>;
  const hints = Math.min(11, Math.max(0, Number(body.hints_used ?? 0) || 0));
  const timeMs = Math.min(3_600_000, Math.max(0, Number(body.time_ms ?? 0) || 0));
  const drill = body.drill === true;
  if (!/^[0-9a-f-]{36}$/i.test(clientAttemptId) || !/^[0-9a-f-]{36}$/i.test(exerciseId)) {
    return NextResponse.json({ error: "bad ids" }, { status: 400 });
  }

  const svc = createServiceSupabaseClient();

  // The exercise's lesson + course, and the learner's enrolment in it.
  const { data: lessonJoin } = await svc
    .from("meysuperpower_exercises")
    .select("lesson_id")
    .eq("id", exerciseId)
    .maybeSingle();
  if (!lessonJoin) return NextResponse.json({ error: "unknown exercise" }, { status: 400 });
  const { data: lesson } = await svc
    .from("meysuperpower_lessons")
    .select("id,course_id,sort")
    .eq("id", lessonJoin.lesson_id as string)
    .maybeSingle();
  if (!lesson) return NextResponse.json({ error: "unknown lesson" }, { status: 400 });

  const { data: enrolment } = await svc
    .from("meysuperpower_enrolments")
    .select("id")
    .eq("user_id", data.user.id)
    .eq("course_id", lesson.course_id as string)
    .maybeSingle();
  if (!enrolment) return NextResponse.json({ error: "not enrolled" }, { status: 403 });

  if (drill) {
    // Drills are revisits: only exercises already answered correctly once.
    const { data: prior } = await svc
      .from("meysuperpower_attempts")
      .select("id")
      .eq("user_id", data.user.id)
      .eq("exercise_id", exerciseId)
      .eq("correct", true)
      .limit(1)
      .maybeSingle();
    if (!prior) return NextResponse.json({ error: "drill exercise not yet mastered" }, { status: 403 });
  } else {
    // Sequential progress: every earlier lesson in the course must be
    // complete before new work in this lesson counts.
    const { data: earlier } = await svc
      .from("meysuperpower_lessons")
      .select("id")
      .eq("course_id", lesson.course_id as string)
      .lt("sort", lesson.sort as number)
      .order("sort");
    for (const l of earlier ?? []) {
      const { data: done } = await svc.rpc("meysuperpower_lesson_complete", {
        p_user: data.user.id,
        p_lesson: l.id as string,
      });
      if (!done) {
        return NextResponse.json({ error: "earlier lesson not complete", lesson_id: l.id }, { status: 403 });
      }
    }
  }

  const { data: graded, error } = await svc.rpc("meysuperpower_apply_attempt", {
    p_user: data.user.id,
    p_client_attempt_id: clientAttemptId,
    p_exercise_id: exerciseId,
    p_answer: answer,
    p_hints: hints,
    p_time_ms: timeMs,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const result = (graded ?? {}) as Record<string, unknown>;
  let certificate: Awaited<ReturnType<typeof mintCertificateIfComplete>> | null = null;
  if (result.course_complete === true) {
    try {
      const { data: summary } = await svc
        .from("meysuperpower_user_summary")
        .select("lessons_done,courses_done")
        .eq("user_id", data.user.id)
        .maybeSingle();
      const rank = rankTierFor(
        Number(summary?.lessons_done ?? 0),
        Number(summary?.courses_done ?? 0),
      );
      certificate = await mintCertificateIfComplete(data.user.id, String(lesson.course_id), rank);
    } catch (e) {
      certificate = { minted: false };
      console.error("certificate mint failed", e);
    }
  }
  return NextResponse.json({ ...result, certificate });
}
