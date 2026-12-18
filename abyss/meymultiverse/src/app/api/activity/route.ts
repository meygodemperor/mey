/** GET /api/activity?workspaceId= — the Call seat feed (member-only). */
import { jsonError, membershipOf, sessionUser } from "@/lib/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!role) return jsonError(403, "Not a member of this workspace.");
  const { data } = await supabase
    .from("meymultiverse_activity").select("*")
    .eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(60);
  return Response.json({ activity: data ?? [] });
}
