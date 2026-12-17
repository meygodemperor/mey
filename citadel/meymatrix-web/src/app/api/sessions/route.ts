import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/sessions — the only door for manual session logging
 * (online form and offline outbox flush both land here).
 * client_session_id makes retries idempotent: a duplicate returns
 * { duplicate: true } instead of counting the run twice.
 */
function numOrNull(v: unknown): number | null {
  const n = Number(v);
  return v === null || v === undefined || v === "" || Number.isNaN(n) ? null : n;
}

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

  const scenarioSlug = String(body.scenario_slug ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!scenarioSlug) {
    return NextResponse.json({ error: "scenario is required" }, { status: 400 });
  }
  const score = numOrNull(body.score);
  if (score !== null && (score < 0 || score > 100)) {
    return NextResponse.json({ error: "score must be 0–100" }, { status: 400 });
  }
  const attemptsRaw = numOrNull(body.attempts);
  const attempts = attemptsRaw !== null && attemptsRaw >= 1 ? Math.floor(attemptsRaw) : 1;
  const playedRaw = String(body.played_at ?? "");
  const playedAt = playedRaw && !Number.isNaN(new Date(playedRaw).getTime())
    ? new Date(playedRaw).toISOString()
    : new Date().toISOString();
  const clientSessionId = String(body.client_session_id ?? "").trim() || null;
  const skillId = body.skill_id ? String(body.skill_id) : null;

  const { data: row, error } = await client
    .from("meymatrix_sessions")
    .insert({
      user_id: data.user.id,
      client_session_id: clientSessionId,
      scenario_slug: scenarioSlug,
      skill_id: skillId,
      duration_sec: (() => { const n = numOrNull(body.duration_sec); return n !== null && n >= 0 ? Math.round(n) : null; })(),
      score,
      heart_rate_avg: (() => { const n = numOrNull(body.heart_rate_avg); return n !== null && n >= 30 && n <= 220 ? Math.round(n) : null; })(),
      heart_rate_max: (() => { const n = numOrNull(body.heart_rate_max); return n !== null && n >= 30 && n <= 240 ? Math.round(n) : null; })(),
      attempts,
      source: "manual",
      played_at: playedAt,
    })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ duplicate: true, client_session_id: clientSessionId });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ session: row });
}
