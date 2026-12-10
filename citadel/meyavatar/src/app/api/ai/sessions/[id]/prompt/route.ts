import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiPrimary, meyAiPrimaryMissing, meyAiPrompt } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Send one prompt (typed or dictated) into a primary session. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  const { text } = (await request.json().catch(() => ({}))) as { text?: unknown };
  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "A prompt needs text." }, { status: 400 });
  }
  try {
    const { id } = await params;
    return NextResponse.json({ result: await meyAiPrompt(primary, id, text.trim()) });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
