import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiErrorResponse, meyAiListModels, meyAiPrimary, meyAiPrimaryMissing } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Model list on the primary, trimmed to id/name/provider for the page. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const primary = meyAiPrimary();
  if (!primary) return meyAiPrimaryMissing();
  try {
    const models = await meyAiListModels(primary);
    const trimmed = models.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const model = item as Record<string, unknown>;
      const id = typeof model.id === "string" ? model.id : typeof model.modelID === "string" ? model.modelID : "";
      if (!id) return [];
      return [{
        id,
        name: typeof model.name === "string" && model.name ? model.name : id,
        providerID: typeof model.providerID === "string" ? model.providerID : "",
      }];
    });
    return NextResponse.json({ models: trimmed });
  } catch (error) {
    return meyAiErrorResponse(error);
  }
}
