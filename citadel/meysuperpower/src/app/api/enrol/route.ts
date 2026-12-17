import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/enrol — enrol the signed-in learner in a published course.
 * Free in v1 (no payments): enrolment is stated, recorded, and owned
 * by the learner via RLS (insert with check user_id = auth.uid()).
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
  const courseId = String(body.course_id ?? "");
  if (!/^[a-z0-9-]{2,64}$/.test(courseId)) {
    return NextResponse.json({ error: "bad course id" }, { status: 400 });
  }

  const { data: course } = await session
    .from("meysuperpower_courses")
    .select("id,published")
    .eq("id", courseId)
    .maybeSingle();
  if (!course?.published) return NextResponse.json({ error: "course not available" }, { status: 404 });

  const { data: profile } = await session
    .from("meysuperpower_profiles")
    .select("cohort_id")
    .eq("id", data.user.id)
    .maybeSingle();

  const { error } = await session.from("meysuperpower_enrolments").insert({
    user_id: data.user.id,
    course_id: courseId,
    cohort_id: profile?.cohort_id ?? null,
  });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ enrolled: true, already: true });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ enrolled: true, already: false });
}
