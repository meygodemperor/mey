/**
 * Personal token minting from the /mcp seat — the no-browser connection.
 * The caller's session guards it; the insert runs through the service role
 * with the session's user id. The raw token is returned exactly once.
 */
import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyMcpCreatePersonalToken } from "@/lib/mcp/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const minted = await meyMcpCreatePersonalToken(user.id);
  return NextResponse.json(minted);
}
