import { NextResponse } from "next/server";
import { fail, numField, ok, requireSeatApi, strField } from "@/lib/api";

const OPERATORS = [">", ">=", "<", "<=", "="];

export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = strField(body, "name", 120);
  const description = strField(body, "description", 500);
  const triggerDeviceId = strField(body, "triggerDeviceId", 80) || null;
  const operator = strField(body, "operator", 4) || ">";
  const threshold = numField(body, "threshold");
  const actionText = strField(body, "actionText", 300);
  if (name.length < 3) return fail("Name the routine.");
  if (!triggerDeviceId) return fail("Pick the device whose logged reading triggers this routine.");
  if (!OPERATORS.includes(operator)) return fail("Unknown operator.");
  if (threshold == null) return fail("Give the threshold a number.");
  if (actionText.length < 3) return fail("Write the action task the routine creates.");
  const { data: device } = await svc
    .from("meyparadise_devices")
    .select("id, unit")
    .eq("id", triggerDeviceId)
    .eq("home_id", seat.home.id)
    .maybeSingle();
  if (!device) return fail("Unknown trigger device for this home.", 404);
  const { data, error } = await svc
    .from("meyparadise_routines")
    .insert({
      home_id: seat.home.id,
      name,
      description,
      trigger_device_id: triggerDeviceId,
      metric: strField(body, "metric", 40) || String(device.unit ?? ""),
      operator,
      threshold,
      action_text: actionText,
      created_by: seat.profile.id,
    })
    .select("id, name")
    .single();
  if (error) return fail(error.message, 500);
  return ok({ routine: data }, 201);
}

export async function PATCH(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = strField(body, "id", 80);
  const enabled = body.enabled === true;
  if (!id) return fail("A routine id is required.");
  const { error } = await svc
    .from("meyparadise_routines")
    .update({ enabled })
    .eq("id", id)
    .eq("home_id", seat.home.id);
  if (error) return fail(error.message, 500);
  return ok({ id, enabled });
}
