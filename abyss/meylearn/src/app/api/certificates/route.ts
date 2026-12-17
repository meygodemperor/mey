import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { mintCertificateIfComplete } from "@/lib/server-cert";

/**
 * POST /api/certificates — mint (or fetch) the caller's certificate for
 * a course they have completed at mastery. The attempts route also mints
 * opportunistically; this endpoint is the explicit "Claim" door.
 */
export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data } = await session.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { course_id?: string } | null;
  const courseId = String(body?.course_id ?? "");
  if (!courseId) return NextResponse.json({ error: "course_id required" }, { status: 400 });
  try {
    const result = await mintCertificateIfComplete(data.user.id, courseId);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "mint failed" }, { status: 500 });
  }
}
