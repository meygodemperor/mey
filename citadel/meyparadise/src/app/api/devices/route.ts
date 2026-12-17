import { NextResponse } from "next/server";
import { fail, ok, requireSeatApi, strField } from "@/lib/api";

const KINDS = ["sensor", "light", "lock", "climate", "power", "security", "other"];

/** POST registers a device; PATCH sets the owner-logged state. */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = strField(body, "name", 120);
  const kind = strField(body, "kind", 20) || "other";
  const roomId = strField(body, "roomId", 80) || null;
  const unit = strField(body, "unit", 20);
  const state = strField(body, "state", 80);
  if (name.length < 2) return fail("Give the device a name.");
  if (!KINDS.includes(kind)) return fail("Unknown device kind.");
  const { data, error } = await svc
    .from("meyparadise_devices")
    .insert({ home_id: seat.home.id, room_id: roomId, name, kind, unit, state, state_note: "Registered by hand." })
    .select("id, name")
    .single();
  if (error) return fail(error.message.includes("unique") ? "A device with that name already exists in this home." : error.message, 409);
  return ok({ device: data }, 201);
}

export async function PATCH(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const deviceId = strField(body, "deviceId", 80);
  const state = strField(body, "state", 80);
  const note = strField(body, "note", 300);
  if (!deviceId || !state) return fail("A device and its new state are required.");
  const { data: device } = await svc
    .from("meyparadise_devices")
    .select("id, kind, name")
    .eq("id", deviceId)
    .eq("home_id", seat.home.id)
    .maybeSingle();
  if (!device) return fail("Unknown device for this home.", 404);
  const { error } = await svc
    .from("meyparadise_devices")
    .update({ state, state_note: note, updated_at: new Date().toISOString() })
    .eq("id", deviceId);
  if (error) return fail(error.message, 500);
  // Lock/security state changes also land in the security log as recorded entries.
  if (device.kind === "lock" || device.kind === "security") {
    await svc.from("meyparadise_security_events").insert({
      home_id: seat.home.id,
      device_id: deviceId,
      kind: device.kind === "lock" ? "lock" : state.toLowerCase().includes("disarm") ? "disarm" : "arm",
      state,
      note: note || `${device.name} state recorded by ${seat.profile.displayName}.`,
      recorded_by: seat.profile.id,
    });
  }
  return ok({ deviceId, state });
}
