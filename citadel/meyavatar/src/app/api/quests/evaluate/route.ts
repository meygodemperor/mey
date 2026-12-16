import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { evaluateMeyQuestsForUser } from "@/lib/mcp/quest-eval";
import { meyToday } from "@/lib/transcend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Cloud quest evaluation ping — the PWA calls this (debounced) after any
 * board/manifestation write lands locally. The evaluator reads current
 * Supabase state and converges quest scripts; calls before sync catch up
 * harmlessly, and the next ping after convergence finishes the job.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { day?: string };
  const day = body.day && DAY_PATTERN.test(body.day) ? body.day : meyToday();

  try {
    const summary = await evaluateMeyQuestsForUser(user.id, day);
    return NextResponse.json(summary);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Evaluation failed." },
      { status: 500 },
    );
  }
}
