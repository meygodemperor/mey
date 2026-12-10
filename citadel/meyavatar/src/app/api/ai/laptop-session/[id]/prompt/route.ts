import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiLaptop, meyAiPrompt } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Send a message directly into a laptop subagent session. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const laptop = meyAiLaptop();
  if (!laptop) {
    return NextResponse.json({ error: "Laptop subagent is not configured.", code: "laptop_unconfigured" }, { status: 503 });
  }
  const { text } = (await request.json().catch(() => ({}))) as { text?: unknown };
  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "A prompt needs text." }, { status: 400 });
  }
  try {
    const { id } = await params;
    return NextResponse.json({ result: await meyAiPrompt(laptop, id, text.trim()) });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
