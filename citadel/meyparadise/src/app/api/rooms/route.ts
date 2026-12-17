import { NextResponse } from "next/server";
import { fail, numField, ok, requireSeatApi, strField } from "@/lib/api";

const LEVELS = ["ground", "upper", "lower", "outdoor"];

export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = strField(body, "name", 80);
  const kind = strField(body, "kind", 60);
  const level = strField(body, "level", 20) || "ground";
  if (name.length < 2) return fail("Give the room a name.");
  if (!LEVELS.includes(level)) return fail("Unknown level.");
  const gridX = numField(body, "gridX") ?? 0;
  const gridY = numField(body, "gridY") ?? 0;
  const { count } = await svc
    .from("meyparadise_rooms")
    .select("id", { count: "exact", head: true })
    .eq("home_id", seat.home.id);
  const { data, error } = await svc
    .from("meyparadise_rooms")
    .insert({
      home_id: seat.home.id,
      name,
      kind,
      level,
      grid_x: Math.trunc(gridX),
      grid_y: Math.trunc(gridY),
      grid_w: Math.max(1, Math.trunc(numField(body, "gridW") ?? 1)),
      grid_h: Math.max(1, Math.trunc(numField(body, "gridH") ?? 1)),
      sort: (count ?? 0) + 1,
    })
    .select("id, name")
    .single();
  if (error) return fail(error.message.includes("unique") ? "A room with that name already exists." : error.message, 409);
  return ok({ room: data }, 201);
}
