import { NextResponse } from "next/server";
import { fail, numField, ok, requireSeatApi, strField } from "@/lib/api";
import { crosses } from "@/lib/derive";

/**
 * POST a user-logged reading. Inserts the reading (source pinned to
 * "user-logged"), then evaluates every enabled routine watching this
 * device: a crossing fires a run row + creates the action task.
 * Offline outbox retries carry client_op_id, which is unique — a
 * replay returns the existing reading instead of double-firing.
 */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const deviceId = strField(body, "deviceId", 80);
  const value = numField(body, "value");
  const note = strField(body, "note", 300);
  const clientOpId = strField(body, "client_op_id", 80) || null;
  if (!deviceId || value == null) return fail("A device and a numeric reading value are required.");

  if (clientOpId) {
    const { data: existing } = await svc
      .from("meyparadise_readings")
      .select("id")
      .eq("client_op_id", clientOpId)
      .maybeSingle();
    if (existing) return ok({ reading: existing, fired: [], replayed: true });
  }

  const { data: device } = await svc
    .from("meyparadise_devices")
    .select("id, name, unit")
    .eq("id", deviceId)
    .eq("home_id", seat.home.id)
    .maybeSingle();
  if (!device) return fail("Unknown device for this home.", 404);

  const { data: reading, error } = await svc
    .from("meyparadise_readings")
    .insert({
      home_id: seat.home.id,
      device_id: deviceId,
      value,
      note,
      source: "user-logged",
      client_op_id: clientOpId,
      recorded_by: seat.profile.id,
    })
    .select("id, value, recorded_at")
    .single();
  if (error || !reading) return fail(error?.message ?? "Could not log the reading.", 500);

  await svc
    .from("meyparadise_devices")
    .update({ state: `reading ${value} ${device.unit}`.trim(), updated_at: new Date().toISOString() })
    .eq("id", deviceId);

  const { data: routines } = await svc
    .from("meyparadise_routines")
    .select("id, name, operator, threshold, action_text, metric")
    .eq("home_id", seat.home.id)
    .eq("enabled", true)
    .eq("trigger_device_id", deviceId);

  const fired: { routine: string; task: string }[] = [];
  for (const routine of routines ?? []) {
    if (!crosses(value, String(routine.operator), Number(routine.threshold))) continue;
    const outcome = `${routine.name}: ${device.name} logged ${value} ${device.unit || routine.metric}, crossing ${routine.operator} ${routine.threshold}. Task created.`;
    const { error: runError } = await svc.from("meyparadise_routine_runs").insert({
      home_id: seat.home.id,
      routine_id: routine.id,
      reading_id: reading.id,
      fired_value: value,
      outcome,
    });
    if (runError) continue;
    const { data: task } = await svc
      .from("meyparadise_tasks")
      .insert({
        home_id: seat.home.id,
        routine_id: routine.id,
        title: String(routine.action_text),
        detail: outcome,
      })
      .select("id, title")
      .single();
    if (task) fired.push({ routine: String(routine.name), task: String(task.title) });
  }

  return ok({ reading, fired }, 201);
}
