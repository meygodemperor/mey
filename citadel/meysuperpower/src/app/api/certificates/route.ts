import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import { mintCertificateIfComplete } from "@/lib/server-cert";
import { rankTierFor } from "@/lib/ranks";

/**
 * POST /api/certificates — mint the learner's credential for a course
 * they have completed (also attempted automatically after the grading
 * RPC reports course completion; this door covers retries).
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

  const svc = createServiceSupabaseClient();
  const { data: summary } = await svc
    .from("meysuperpower_user_summary")
    .select("lessons_done,courses_done")
    .eq("user_id", data.user.id)
    .maybeSingle();
  const rank = rankTierFor(Number(summary?.lessons_done ?? 0), Number(summary?.courses_done ?? 0));

  try {
    const result = await mintCertificateIfComplete(data.user.id, courseId, rank);
    return NextResponse.json(result);
  } catch (e) {
    console.error("certificate mint failed", e);
    return NextResponse.json({ error: "mint failed" }, { status: 500 });
  }
}
