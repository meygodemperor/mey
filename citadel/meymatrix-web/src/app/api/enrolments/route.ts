import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/enrolments { programmeId } — enrol the signed-in trainee
 * in a programme, starting at its first stage. Idempotent: an
 * existing enrolment is returned unchanged.
 */
export async function POST(request: NextRequest) {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const programmeId = String(body.programmeId ?? "");
  if (!programmeId) return NextResponse.json({ error: "programmeId required" }, { status: 400 });

  const { data: existing } = await client
    .from("meymatrix_enrolments")
    .select("*")
    .eq("user_id", data.user.id)
    .eq("programme_id", programmeId)
    .maybeSingle();
  if (existing) return NextResponse.json({ enrolment: existing, already: true });

  const { data: firstStage } = await client
    .from("meymatrix_programme_stages")
    .select("id")
    .eq("programme_id", programmeId)
    .order("sort")
    .limit(1)
    .maybeSingle();

  const { data: row, error } = await client
    .from("meymatrix_enrolments")
    .insert({
      user_id: data.user.id,
      programme_id: programmeId,
      current_stage_id: firstStage?.id ?? null,
    })
    .select("*")
    .single();
  if (error || !row) {
    return NextResponse.json({ error: error?.message ?? "enrolment failed" }, { status: 400 });
  }
  return NextResponse.json({ enrolment: row });
}
