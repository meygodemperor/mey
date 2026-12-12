/**
 * POST /api/council/check {workspaceId} — runs the pure checker over the
 * workspace's own bible rows and regenerates meymultiverse_findings
 * (delete-then-insert per run, via the service client after membership).
 * GET returns the latest run + a stale flag when bible rows changed
 * after it. The checker reports; it never edits a bible row.
 */
import { runChecker, type CheckerData } from "@/lib/checker";
import type { CalendarConfig } from "@/lib/board-types";
import { jsonError, logActivity, membershipOf, roleAtLeast, serviceClient, sessionUser } from "@/lib/server";

export const runtime = "nodejs";

async function fetchBible(supabase: Awaited<ReturnType<typeof sessionUser>> extends { supabase: infer S } | null ? S : never, workspaceId: string) {
  const tables = [
    "meymultiverse_entries", "meymultiverse_characters", "meymultiverse_powers",
    "meymultiverse_grants", "meymultiverse_relationships", "meymultiverse_places",
    "meymultiverse_events", "meymultiverse_issues",
  ] as const;
  const results = await Promise.all([
    supabase.from("meymultiverse_workspaces").select("points_pool").eq("id", workspaceId).single(),
    supabase.from("meymultiverse_calendar").select("config").eq("workspace_id", workspaceId).maybeSingle(),
    ...tables.map((t) => supabase.from(t).select("*").eq("workspace_id", workspaceId)),
  ]);
  const ws = results[0].data as { points_pool: number } | null;
  const cal = results[1].data as { config: CalendarConfig } | null;
  const byTable = Object.fromEntries(tables.map((t, i) => [t, (results[2 + i].data ?? []) as Record<string, unknown>[]]));
  const data: CheckerData = {
    pool: Number(ws?.points_pool ?? 100),
    calendar: cal?.config ?? null,
    entries: byTable.meymultiverse_entries as never,
    characters: byTable.meymultiverse_characters as never,
    powers: byTable.meymultiverse_powers as never,
    grants: byTable.meymultiverse_grants as never,
    relationships: byTable.meymultiverse_relationships as never,
    places: byTable.meymultiverse_places as never,
    events: byTable.meymultiverse_events as never,
    issues: byTable.meymultiverse_issues as never,
  };
  const maxUpdated = [...tables.flatMap((t) => byTable[t])]
    .map((r) => String(r.updated_at ?? ""))
    .sort()
    .at(-1) ?? null;
  return { data, maxUpdated };
}

export async function POST(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { workspaceId?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON {workspaceId}.");
  }
  if (!body.workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, body.workspaceId);
  if (!roleAtLeast(role, "editor")) return jsonError(403, "Editors and owners run the checker.");
  const { data } = await fetchBible(supabase, body.workspaceId);
  const findings = runChecker(data);
  const runAt = new Date().toISOString();
  const service = serviceClient();
  const { error: delErr } = await service.from("meymultiverse_findings").delete().eq("workspace_id", body.workspaceId);
  if (delErr) return jsonError(400, delErr.message);
  if (findings.length) {
    const { error: insErr } = await service.from("meymultiverse_findings").insert(
      findings.map((f) => ({ workspace_id: body.workspaceId, rule: f.rule, message: f.message, entity_id: f.entity_id, run_at: runAt })),
    );
    if (insErr) return jsonError(400, insErr.message);
  }
  await logActivity(body.workspaceId, user, `ran the checker — ${findings.length} finding${findings.length === 1 ? "" : "s"}`, "");
  return Response.json({ findings, runAt });
}

export async function GET(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!role) return jsonError(403, "Not a member of this workspace.");
  const { data: findings } = await supabase
    .from("meymultiverse_findings").select("*")
    .eq("workspace_id", workspaceId).order("run_at", { ascending: false }).limit(200);
  const runAt = findings?.[0]?.run_at ?? null;
  let stale = false;
  if (runAt) {
    const { maxUpdated } = await fetchBible(supabase, workspaceId);
    stale = maxUpdated != null && maxUpdated > runAt;
  }
  return Response.json({ findings: findings ?? [], runAt, stale });
}
