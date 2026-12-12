/**
 * GET /api/search?q=&workspaceId= — Postgres FTS over bible entries
 * (generated tsvector + GIN). Empty query = most recently edited.
 * Member-only; no external search service.
 */
import { jsonError, membershipOf, sessionUser } from "@/lib/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const params = new URL(request.url).searchParams;
  const workspaceId = params.get("workspaceId") ?? "";
  const q = (params.get("q") ?? "").trim().slice(0, 120);
  if (!workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!role) return jsonError(403, "Not a member of this workspace.");

  if (!q) {
    const { data } = await supabase
      .from("meymultiverse_entries").select("id,kind,title,body,status,updated_at")
      .eq("workspace_id", workspaceId).order("updated_at", { ascending: false }).limit(20);
    return Response.json({ hits: data ?? [] });
  }
  const { data: fts } = await supabase
    .from("meymultiverse_entries").select("id,kind,title,body,status,updated_at")
    .eq("workspace_id", workspaceId)
    .textSearch("search_tsv", q, { type: "websearch" })
    .order("updated_at", { ascending: false }).limit(30);
  if (fts && fts.length) return Response.json({ hits: fts });
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const { data } = await supabase
    .from("meymultiverse_entries").select("id,kind,title,body,status,updated_at")
    .eq("workspace_id", workspaceId)
    .or(`title.ilike.${like},body.ilike.${like}`)
    .order("updated_at", { ascending: false }).limit(30);
  return Response.json({ hits: data ?? [] });
}
