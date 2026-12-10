import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiLaptop, meyAiPing, meyAiPrimary } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Reachability of the primary (always-on) and laptop (delegation) backends. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  const laptop = meyAiLaptop();
  const [primaryReachable, laptopReachable] = await Promise.all([meyAiPing(primary), meyAiPing(laptop)]);
  return NextResponse.json({
    primary: { configured: primary !== null, reachable: primaryReachable },
    laptop: { configured: laptop !== null, reachable: laptopReachable },
  });
}
