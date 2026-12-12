/** POST /api/remove {store, id, workspaceId} — editor-gated deletes. */
import { STORE_TABLES } from "@/lib/board-types";
import { jsonError, logActivity, membershipOf, roleAtLeast, sessionUser } from "@/lib/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { store?: string; id?: string; workspaceId?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON {store, id, workspaceId}.");
  }
  const store = body.store ?? "";
  const table = STORE_TABLES[store as keyof typeof STORE_TABLES];
  if (!table || store === "workspaces" || store === "memberships" || !body.id) {
    return jsonError(400, "Unknown store or missing ids.");
  }
  let workspaceId = body.workspaceId ?? "";
  if (!workspaceId) {
    // Offline removes carry no payload workspace; the server row knows it.
    const { data: found } = await supabase.from(table).select("workspace_id").eq("id", body.id).maybeSingle();
    workspaceId = String(found?.workspace_id ?? "");
    if (!workspaceId) return jsonError(404, "Row not found.");
  }
  body.workspaceId = workspaceId;
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!roleAtLeast(role, "editor")) return jsonError(403, "Editors and owners can delete in this workspace.");
  const { error } = await supabase.from(table).delete().eq("id", body.id).eq("workspace_id", workspaceId);
  if (error) return jsonError(400, error.message);
  await logActivity(body.workspaceId, user, `deleted ${store}`, body.id);
  return Response.json({ ok: true });
}
