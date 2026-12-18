/**
 * Workspace lifecycle. POST names a new world (owner membership +
 * empty calendar row — the app ships no content of its own); PATCH
 * renames / sets the points pool (owner); DELETE removes it (owner,
 * cascade). GET lists the caller's workspaces (bootstrap fallback).
 */
import { jsonError, logActivity, membershipOf, roleAtLeast, sessionUser } from "@/lib/server";

export const runtime = "nodejs";

export async function GET() {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const { data: mine } = await supabase
    .from("meymultiverse_memberships").select("workspace_id,role,accepted")
    .eq("user_id", user.id).eq("accepted", true);
  const ids = (mine ?? []).map((m) => m.workspace_id);
  if (!ids.length) return Response.json({ workspaces: [] });
  const { data } = await supabase.from("meymultiverse_workspaces").select("*").in("id", ids).order("created_at");
  return Response.json({ workspaces: data ?? [], memberships: mine ?? [] });
}

export async function POST(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { name?: string; pointsPool?: number };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON {name}.");
  }
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  if (!name) return jsonError(400, "Name your workspace first.");
  const poolRaw = Number(body.pointsPool);
  const pointsPool = Number.isFinite(poolRaw) ? Math.min(100000, Math.max(0, Math.trunc(poolRaw))) : 100;

  // No RETURNING on the workspace insert: the row is not SELECT-visible
  // until the owner membership exists (RLS would refuse the returning
  // row). Generate the id, insert blind, membership, calendar, then read.
  const wsId = crypto.randomUUID();
  const { error } = await supabase
    .from("meymultiverse_workspaces")
    .insert({ id: wsId, name, points_pool: pointsPool, created_by: user.id });
  if (error) return jsonError(400, error.message);

  const { error: mErr } = await supabase.from("meymultiverse_memberships").insert({
    workspace_id: wsId, user_id: user.id, email: user.email ?? "", role: "owner", accepted: true,
  });
  if (mErr) return jsonError(400, mErr.message);
  const { error: cErr } = await supabase.from("meymultiverse_calendar").insert({
    workspace_id: wsId,
    config: { eras: [], today: { era: 0, month: 0, day: 1 } },
  });
  if (cErr) return jsonError(400, cErr.message);
  const { data: ws } = await supabase.from("meymultiverse_workspaces").select("*").eq("id", wsId).single();
  await logActivity(wsId, user, "named the workspace", name);
  return Response.json({ workspace: ws }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { workspaceId?: string; name?: string; pointsPool?: number };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON {workspaceId}.");
  }
  if (!body.workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, body.workspaceId);
  if (!roleAtLeast(role, "owner")) return jsonError(403, "Only the owner can change workspace settings.");
  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 80);
  if (body.pointsPool != null) {
    const n = Number(body.pointsPool);
    if (Number.isFinite(n)) patch.points_pool = Math.min(100000, Math.max(0, Math.trunc(n)));
  }
  if (!Object.keys(patch).length) return jsonError(400, "Nothing to change.");
  patch.updated_at = new Date().toISOString();
  const { data, error } = await supabase
    .from("meymultiverse_workspaces").update(patch).eq("id", body.workspaceId).select().single();
  if (error) return jsonError(400, error.message);
  await logActivity(body.workspaceId, user, "changed workspace settings", String(patch.name ?? ""));
  return Response.json({ workspace: data });
}

export async function DELETE(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const url = new URL(request.url);
  const workspaceId = url.searchParams.get("workspaceId") ?? "";
  if (!workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!roleAtLeast(role, "owner")) return jsonError(403, "Only the owner can delete this workspace.");
  const { error } = await supabase.from("meymultiverse_workspaces").delete().eq("id", workspaceId);
  if (error) return jsonError(400, error.message);
  return Response.json({ ok: true });
}
