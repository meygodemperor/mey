import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiGetMessages, meyAiLaptop } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Read one laptop subagent session (opened from a ticket's subagent
 * section). The laptop credentials stay server-side.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const laptop = meyAiLaptop();
  if (!laptop) {
    return NextResponse.json({ error: "Laptop subagent is not configured.", code: "laptop_unconfigured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    return NextResponse.json(await meyAiGetMessages(laptop, id));
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
