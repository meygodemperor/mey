import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/assessments — manual skill assessments (level 1-6).
 * The assessor is the signed-in user; the trainee must be the user
 * themself or a trainee whose coach_id is the user (RLS enforces the
 * same rule; this check gives a readable error first).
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
  const traineeId = String(body.trainee_id ?? "");
  const skillId = String(body.skill_id ?? "");
  const level = Math.floor(Number(body.level));
  const note = String(body.note ?? "").slice(0, 500);
  if (!traineeId || !skillId || !(level >= 1 && level <= 6)) {
    return NextResponse.json({ error: "trainee, skill and a level of 1–6 are required" }, { status: 400 });
  }
  if (traineeId !== data.user.id) {
    const { data: trainee } = await client
      .from("meymatrix_profiles")
      .select("id,coach_id")
      .eq("id", traineeId)
      .maybeSingle();
    if (!trainee || trainee.coach_id !== data.user.id) {
      return NextResponse.json(
        { error: "you can only assess yourself or a trainee assigned to you" },
        { status: 403 },
      );
    }
  }

  const { data: row, error } = await client
    .from("meymatrix_assessments")
    .insert({
      trainee_id: traineeId,
      assessor_id: data.user.id,
      skill_id: skillId,
      level,
      note,
    })
    .select("*")
    .single();
  if (error || !row) {
    return NextResponse.json({ error: error?.message ?? "assessment failed" }, { status: 400 });
  }
  return NextResponse.json({ assessment: row });
}
