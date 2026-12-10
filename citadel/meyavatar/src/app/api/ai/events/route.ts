import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiEvents, meyAiPrimary, meyAiPrimaryMissing } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Live event stream passthrough from the primary. Events are live-only on
 * the OpenCode side (no replay): the page treats any event as "refetch the
 * active session", which stays correct across reconnects.
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    return await meyAiEvents(primary, request.signal);
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
