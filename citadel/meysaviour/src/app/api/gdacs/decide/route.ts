import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asString, isUuid } from "@/lib/seat";
import { gdacsKind, gdacsSeverity } from "@/lib/gdacs";

/**
 * POST /api/gdacs/decide — coordinator accepts or rejects a candidate.
 * Accept: creates a triaged incident (source='gdacs', source_ref=guid)
 * and links the candidate to it, atomically enough for a demo-scale
 * board (candidate status flips only after the incident exists; a
 * replayed accept finds the linked incident and returns it).
 * Reject: candidate marked rejected with the reason kept in-app.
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
  if (!isUuid(body.id)) return seatError("bad candidate id", 400);
  const decision = asString(body.decision, 12);
  if (decision !== "accept" && decision !== "reject") return seatError("decision must be accept or reject", 400);

  const { data: cand } = await client
    .from("meysaviour_gdacs_candidates")
    .select("*")
    .eq("id", body.id)
    .maybeSingle();
  if (!cand) return seatError("candidate not found", 404);
  if (cand.status !== "pending") {
    return NextResponse.json({ id: cand.id, status: cand.status, accepted_incident_id: cand.accepted_incident_id, replay: true });
  }

  if (decision === "reject") {
    const { error } = await client
      .from("meysaviour_gdacs_candidates")
      .update({ status: "rejected" })
      .eq("id", cand.id);
    if (error) return seatError(error.message, 400);
    return NextResponse.json({ id: cand.id, status: "rejected" });
  }

  const { data: incident, error: incErr } = await client
    .from("meysaviour_incidents")
    .insert({
      title: cand.title || `${cand.event_type} alert — ${cand.area_name}`,
      kind: gdacsKind(cand.event_type),
      severity: gdacsSeverity(cand.alert_level),
      area_name: cand.area_name || cand.country,
      lat: cand.lat,
      lng: cand.lng,
      summary: cand.description,
      needs_summary: "Coordinator verification in progress — needs being assessed from the GDACS alert.",
      source: "gdacs",
      source_ref: cand.guid,
      reporter_label: `${profile.display_name || "Coordinator"} accepted GDACS candidate`,
      reported_by: user.id,
      status: "triaged",
    })
    .select("id,code,status")
    .maybeSingle();
  if (incErr) return seatError(incErr.message, 400);
  if (!incident) return seatError("incident creation returned nothing", 400);

  const { error: updErr } = await client
    .from("meysaviour_gdacs_candidates")
    .update({ status: "accepted", accepted_incident_id: incident.id })
    .eq("id", cand.id);
  if (updErr) return seatError(updErr.message, 400);
  return NextResponse.json({ id: cand.id, status: "accepted", accepted_incident_id: incident.id, incident });
}
