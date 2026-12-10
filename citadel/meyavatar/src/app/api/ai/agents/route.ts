import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiListAgents, meyAiPrimary, meyAiPrimaryMissing } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Agent list on the primary, trimmed to id/name/mode for the page. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    const agents = await meyAiListAgents(primary);
    const trimmed = agents.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const agent = item as Record<string, unknown>;
      const id = typeof agent.id === "string" ? agent.id : "";
      if (!id) return [];
      return [{
        id,
        name: typeof agent.name === "string" && agent.name ? agent.name : id,
        mode: typeof agent.mode === "string" ? agent.mode : "",
        hidden: agent.hidden === true,
      }];
    });
    return NextResponse.json({ agents: trimmed });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
