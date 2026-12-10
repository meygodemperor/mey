import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiPrimary, meyAiPrimaryMissing, meyAiReplyPermission } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DECISIONS = new Set(["once", "always", "reject"]);

/** Reply to a pending permission request on the primary. */
export async function POST(request: Request, { params }: { params: Promise<{ sessionID: string; requestID: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  const { decision } = (await request.json().catch(() => ({}))) as { decision?: unknown };
  if (typeof decision !== "string" || !DECISIONS.has(decision)) {
    return NextResponse.json({ error: "Decision must be once, always, or reject." }, { status: 400 });
  }
  try {
    const { sessionID, requestID } = await params;
    return NextResponse.json(await meyAiReplyPermission(primary, sessionID, requestID, decision));
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
