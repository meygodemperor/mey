import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import {
  meyAiCreateSession,
  meyAiErrorResponse,
  meyAiListSessions,
  meyAiPrimary,
  meyAiPrimaryMissing,
} from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Primary session list for the AI page. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    return NextResponse.json({ sessions: await meyAiListSessions(primary) });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}

/** Create a new session on the primary. */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    return NextResponse.json({ session: await meyAiCreateSession(primary) }, { status: 201 });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
