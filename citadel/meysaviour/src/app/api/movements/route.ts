import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asString, isUuid } from "@/lib/seat";

/**
 * POST /api/movements — append-only shelter/stock movements.
 * { kind:"shelter", shelter_id, delta_beds, reason } moves beds in/out;
 * { kind:"stock", item_id, shelter_id?, delta_qty, reason } moves stock.
 * Boards derive occupancy and on-hand from these rows — no counters.
 */
export async function POST(request: NextRequest) {
  const gate = await requireSeat();
  if ("error" in gate) return gate.error;
  const { client, user } = gate.ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }
  const kind = asString(body.kind, 16);
  const reason = asString(body.reason, 500);

  if (kind === "shelter") {
    if (!isUuid(body.shelter_id)) return seatError("a shelter is required", 400);
    const delta = Number(body.delta_beds);
    if (!Number.isInteger(delta) || delta === 0) return seatError("bed movement must be a non-zero whole number", 400);
    const { data, error } = await client
      .from("meysaviour_shelter_movements")
      .insert({ shelter_id: body.shelter_id, delta_beds: delta, reason, recorded_by: user.id })
      .select("id,delta_beds")
      .maybeSingle();
    if (error) return seatError(error.message, 400);
    return NextResponse.json({ ...data, created: true }, { status: 201 });
  }

  if (kind === "stock") {
    if (!isUuid(body.item_id)) return seatError("a stock item is required", 400);
    const delta = Number(body.delta_qty);
    if (!Number.isFinite(delta) || delta === 0) return seatError("stock movement must be a non-zero number", 400);
    if (body.shelter_id !== undefined && body.shelter_id !== null && body.shelter_id !== "" && !isUuid(body.shelter_id)) {
      return seatError("bad shelter id", 400);
    }
    const { data, error } = await client
      .from("meysaviour_stock_movements")
      .insert({
        item_id: body.item_id,
        shelter_id: isUuid(body.shelter_id) ? body.shelter_id : null,
        delta_qty: delta,
        reason,
        recorded_by: user.id,
      })
      .select("id,delta_qty")
      .maybeSingle();
    if (error) return seatError(error.message, 400);
    return NextResponse.json({ ...data, created: true }, { status: 201 });
  }

  return seatError("kind must be shelter or stock", 400);
}
