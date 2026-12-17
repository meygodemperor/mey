import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asInt, asString, isUuid } from "@/lib/seat";
import type { Availability } from "@/lib/board-types";

const AVAIL: Availability[] = ["available", "deployed", "standby", "rest"];

/**
 * POST /api/teams — coordinator registers a response team;
 * { action:"availability", id, availability } is coordinator-any-team
 * or responder-own-team (profile.team_id).
 */
export async function POST(request: NextRequest) {
  const gate = await requireSeat();
  if ("error" in gate) return gate.error;
  const { client, profile } = gate.ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }

  if (body.action === "availability") {
    if (!isUuid(body.id)) return seatError("bad team id", 400);
    const availability = asString(body.availability, 16) as Availability;
    if (!AVAIL.includes(availability)) return seatError("unknown availability", 400);
    if (profile.role !== "coordinator" && profile.team_id !== body.id) {
      return seatError("responders set availability for their own team only", 403);
    }
    const { data, error } = await client
      .from("meysaviour_teams")
      .update({ availability })
      .eq("id", body.id)
      .select("id,name,availability")
      .maybeSingle();
    if (error) return seatError(error.message, 400);
    if (!data) return seatError("team not found", 404);
    return NextResponse.json(data);
  }

  if (profile.role !== "coordinator") return seatError("coordinators register teams", 403);
  const name = asString(body.name, 120).trim();
  if (name.length < 3) return seatError("a team name is needed", 400);
  const skills = asString(body.skills, 400)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
  const { data, error } = await client
    .from("meysaviour_teams")
    .insert({
      name,
      base_area: asString(body.base_area, 160),
      skills,
      capacity_people: Math.max(0, asInt(body.capacity_people, 0)),
      lead_name: asString(body.lead_name, 120),
      notes: asString(body.notes, 1000),
      availability: "available",
    })
    .select("id,name")
    .maybeSingle();
  if (error) return seatError(error.message, 400);
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
