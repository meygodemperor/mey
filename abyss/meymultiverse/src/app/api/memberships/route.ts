/**
 * Memberships. GET lists a workspace's members (service read after a
 * membership check — RLS shows each user only their own row). POST
 * invites by email (owner any role; editor viewer-only) or accepts the
 * caller's own pending invite. PATCH changes a role (owner). DELETE
 * removes a member (owner; never the last owner).
 */
import { jsonError, logActivity, membershipOf, roleAtLeast, serviceClient, sessionUser } from "@/lib/server";
import type { MemberRole } from "@/lib/board-types";

export const runtime = "nodejs";

const ROLES: MemberRole[] = ["owner", "editor", "viewer"];

export async function GET(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!role) return jsonError(403, "Not a member of this workspace.");
  const { data, error } = await serviceClient()
    .from("meymultiverse_memberships").select("*")
    .eq("workspace_id", workspaceId).order("created_at");
  if (error) return jsonError(400, error.message);
  return Response.json({ members: data ?? [], myRole: role });
}

export async function POST(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { workspaceId?: string; email?: string; role?: string; accept?: boolean };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON.");
  }
  const service = serviceClient();

  // Accept own pending invite (matched by signed-in email).
  if (body.accept) {
    const email = (user.email ?? "").toLowerCase();
    const { data, error } = await service
      .from("meymultiverse_memberships")
      .update({ accepted: true, user_id: user.id })
      .eq("email", email).eq("accepted", false)
      .select();
    if (error) return jsonError(400, error.message);
    return Response.json({ accepted: data ?? [] });
  }

  const workspaceId = body.workspaceId ?? "";
  const email = (body.email ?? "").trim().toLowerCase().slice(0, 254);
  const inviteRole = (ROLES.includes(body.role as MemberRole) ? body.role : "viewer") as MemberRole;
  if (!workspaceId || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return jsonError(400, "A valid email is required.");
  const caller = await membershipOf(supabase, user.id, workspaceId);
  if (!roleAtLeast(caller, "editor")) return jsonError(403, "Editors and owners can invite.");
  if (inviteRole !== "viewer" && caller !== "owner") {
    return jsonError(403, "Only the owner can invite editors or owners.");
  }
  const { data, error } = await service
    .from("meymultiverse_memberships")
    .upsert({ workspace_id: workspaceId, email, role: inviteRole, accepted: false, user_id: null }, { onConflict: "workspace_id,email" })
    .select().single();
  if (error) return jsonError(400, error.message);
  await logActivity(workspaceId, user, `invited ${inviteRole}`, email);
  return Response.json({ member: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { workspaceId?: string; membershipId?: string; role?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON.");
  }
  if (!body.workspaceId || !body.membershipId || !ROLES.includes(body.role as MemberRole)) {
    return jsonError(400, "workspaceId, membershipId and a valid role are required.");
  }
  const caller = await membershipOf(supabase, user.id, body.workspaceId);
  if (caller !== "owner") return jsonError(403, "Only the owner can change roles.");
  const service = serviceClient();
  const { data: target } = await service
    .from("meymultiverse_memberships").select("role").eq("id", body.membershipId).eq("workspace_id", body.workspaceId).maybeSingle();
  if (!target) return jsonError(404, "Member not found.");
  if (target.role === "owner" && body.role !== "owner") {
    const { count } = await service
      .from("meymultiverse_memberships").select("id", { count: "exact", head: true })
      .eq("workspace_id", body.workspaceId).eq("role", "owner").eq("accepted", true);
    if ((count ?? 0) <= 1) return jsonError(400, "A workspace must keep at least one owner.");
  }
  const { data, error } = await service
    .from("meymultiverse_memberships").update({ role: body.role })
    .eq("id", body.membershipId).select().single();
  if (error) return jsonError(400, error.message);
  await logActivity(body.workspaceId, user, `set role ${body.role}`, body.membershipId);
  return Response.json({ member: data });
}

export async function DELETE(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const url = new URL(request.url);
  const workspaceId = url.searchParams.get("workspaceId") ?? "";
  const membershipId = url.searchParams.get("membershipId") ?? "";
  if (!workspaceId || !membershipId) return jsonError(400, "workspaceId and membershipId required.");
  const caller = await membershipOf(supabase, user.id, workspaceId);
  if (caller !== "owner") return jsonError(403, "Only the owner can remove members.");
  const service = serviceClient();
  const { data: target } = await service
    .from("meymultiverse_memberships").select("role").eq("id", membershipId).maybeSingle();
  if (!target) return jsonError(404, "Member not found.");
  if (target.role === "owner") {
    const { count } = await service
      .from("meymultiverse_memberships").select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId).eq("role", "owner").eq("accepted", true);
    if ((count ?? 0) <= 1) return jsonError(400, "A workspace must keep at least one owner.");
  }
  const { error } = await service.from("meymultiverse_memberships").delete().eq("id", membershipId);
  if (error) return jsonError(400, error.message);
  await logActivity(workspaceId, user, "removed a member", membershipId);
  return Response.json({ ok: true });
}
