import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiGetMessages, meyAiPrimary, meyAiPrimaryMissing } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Messages of one primary session, oldest first. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    const { id } = await params;
    return NextResponse.json(await meyAiGetMessages(primary, id));
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
