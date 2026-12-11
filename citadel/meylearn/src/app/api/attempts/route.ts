import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import { mintCertificateIfComplete } from "@/lib/server-cert";

/**
 * POST /api/attempts — the only door for attempt mutations.
 * The session identifies the learner; the service client calls the
 * grading RPC, which grades, derives mastery, runs SM-2 and appends XP
 * in SQL. client_attempt_id makes retries (e.g. offline outbox flush)
 * idempotent: the RPC returns the stored result for duplicates.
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
  const hints = Math.min(10, Math.max(0, Number(body.hints_used ?? 0) || 0));
  const timeMs = Math.min(3_600_000, Math.max(0, Number(body.time_ms ?? 0) || 0));
  if (!/^[0-9a-f-]{36}$/i.test(clientAttemptId) || !/^[0-9a-f-]{36}$/i.test(exerciseId)) {
    return NextResponse.json({ error: "bad ids" }, { status: 400 });
  }

  const svc = createServiceSupabaseClient();
  const { data: graded, error } = await svc.rpc("meylearn_apply_attempt", {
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
  if (result.mastered === true) {
    const { data: skill } = await svc
      .from("meylearn_skills")
      .select("course_id")
      .eq("id", String(result.skill_id ?? ""))
      .maybeSingle();
    if (skill?.course_id) {
      try {
        certificate = await mintCertificateIfComplete(data.user.id, String(skill.course_id));
      } catch (e) {
        certificate = { minted: false };
        console.error("certificate mint failed", e);
      }
    }
  }
  return NextResponse.json({ ...result, certificate });
}
