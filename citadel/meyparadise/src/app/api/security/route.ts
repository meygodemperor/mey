import { NextResponse } from "next/server";
import { fail, ok, requireSeatApi, strField } from "@/lib/api";

const KINDS = ["lock", "arm", "disarm", "event", "check"];

/**
 * POST a recorded security entry. Lock/arm states are entries the
 * owner records — the current state is the latest lock/arm row, so
 * this log is the truth the Security seat derives from.
 */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const kind = strField(body, "kind", 20) || "event";
  const state = strField(body, "state", 80);
  const note = strField(body, "note", 300);
  const deviceId = strField(body, "deviceId", 80) || null;
  if (!KINDS.includes(kind)) return fail("Unknown security entry kind.");
  if ((kind === "arm" || kind === "disarm" || kind === "lock") && !state) {
    return fail("Record the state (for example: armed, locked).");
  }
  const { data, error } = await svc
    .from("meyparadise_security_events")
    .insert({
      home_id: seat.home.id,
      device_id: deviceId,
      kind,
      state: state || kind,
      note,
      recorded_by: seat.profile.id,
    })
    .select("id, kind, state")
    .single();
  if (error) return fail(error.message, 500);
  return ok({ event: data }, 201);
}
