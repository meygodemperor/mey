import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiListPermissions, meyAiPrimary, meyAiPrimaryMissing } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Pending permission requests on the primary (risky actions awaiting a reply). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    return NextResponse.json({ permissions: await meyAiListPermissions(primary) });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
