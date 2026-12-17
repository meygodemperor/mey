import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asString, isUuid } from "@/lib/seat";
import type { DeploymentStatus } from "@/lib/board-types";

const STATUSES: DeploymentStatus[] = ["enroute", "onsite", "complete", "cancelled"];

/**
 * POST /api/deployments — coordinator assigns a team to an incident
 * (the one-live-deployment-per-team index is the backstop);
 * { action:"status", id, status } moves a deployment along.
 */
export async function POST(request: NextRequest) {
  const gate = await requireSeat();
  if ("error" in gate) return gate.error;
  const { client, user, profile } = gate.ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }

  if (body.action === "status") {
    if (!isUuid(body.id)) return seatError("bad deployment id", 400);
    const status = asString(body.status, 16) as DeploymentStatus;
    if (!STATUSES.includes(status)) return seatError("unknown status", 400);
    const patch: Record<string, unknown> = { status };
    if (status === "complete") patch.returns_at = new Date().toISOString();
    const { data, error } = await client
      .from("meysaviour_deployments")
      .update(patch)
      .eq("id", body.id)
      .select("id,status")
      .maybeSingle();
    if (error) return seatError(error.message, 400);
    if (!data) return seatError("deployment not found", 404);
    return NextResponse.json(data);
  }

  if (profile.role !== "coordinator") return seatError("coordinators assign teams", 403);
  if (!isUuid(body.team_id) || !isUuid(body.incident_id)) return seatError("team and incident are required", 400);
  const { data, error } = await client
    .from("meysaviour_deployments")
    .insert({
      team_id: body.team_id,
      incident_id: body.incident_id,
      role_label: asString(body.role_label, 200),
      status: "enroute",
      created_by: user.id,
    })
    .select("id,status")
    .maybeSingle();
  if (error) {
    return seatError(
      error.code === "23505" ? "that team already has a live deployment" : error.message,
      400,
    );
  }
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
