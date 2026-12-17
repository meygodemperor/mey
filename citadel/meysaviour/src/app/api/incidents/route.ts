import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asInt, asString, isUuid } from "@/lib/seat";
import { INCIDENT_STATUSES, type IncidentKind, type IncidentStatus } from "@/lib/board-types";

const KINDS: IncidentKind[] = ["flood", "storm", "fire", "earthquake", "medical", "shelter", "heat", "other"];

/**
 * POST /api/incidents — coordinator opens an incident directly, or moves
 * one along the lifecycle with { action: "status", id, status }.
 * Lifecycle: reported -> triaged -> active -> contained -> closed
 * (contained -> active allowed). Moves go through the
 * meysaviour_transition_incident RPC: adjacency + the close-gate
 * (after-action review required) are validated in SQL, and the
 * lifecycle-history trigger stamps the actor in the same transaction.
 */
export async function POST(request: NextRequest) {
  const gate = await requireSeat(["coordinator"]);
  if ("error" in gate) return gate.error;
  const { client, user, profile } = gate.ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }

  if (body.action === "status") {
    if (!isUuid(body.id)) return seatError("bad incident id", 400);
    const status = asString(body.status, 20) as IncidentStatus;
    if (!INCIDENT_STATUSES.includes(status)) return seatError("unknown status", 400);
    const { data, error } = await client.rpc("meysaviour_transition_incident", {
      p_incident: body.id,
      p_to: status,
      p_actor: user.id,
      p_note: asString(body.note, 500),
    });
    if (error) return seatError(error.message, 400);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return seatError("incident not found", 404);
    return NextResponse.json({ id: row.id, code: row.code, status: row.status });
  }

  const title = asString(body.title, 160).trim();
  if (title.length < 4) return seatError("a short title is needed", 400);
  const kindRaw = asString(body.kind, 20);
  const kind = (KINDS.includes(kindRaw as IncidentKind) ? kindRaw : "other") as IncidentKind;
  const { data, error } = await client
    .from("meysaviour_incidents")
    .insert({
      title,
      kind,
      severity: Math.min(5, Math.max(1, asInt(body.severity, 2))),
      area_name: asString(body.area_name, 160),
      summary: asString(body.summary, 2000),
      needs_summary: asString(body.needs_summary, 2000),
      people_affected: Math.max(0, asInt(body.people_affected, 0)),
      status: "triaged",
      source: "coordinator",
      reporter_label: `${profile.display_name || "Coordinator"} (coordinator)`,
      reported_by: user.id,
    })
    .select("id,code,status")
    .maybeSingle();
  if (error) return seatError(error.message, 400);
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
