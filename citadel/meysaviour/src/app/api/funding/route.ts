import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, parseRandToCents, isUuid } from "@/lib/seat";

/**
 * POST /api/funding — coordinator allocates part of a donation to a
 * deployment. The meysaviour_guard_funding trigger refuses allocations
 * past the donation's amount, so the trace can never overdraw a gift.
 */
export async function POST(request: NextRequest) {
  const gate = await requireSeat(["coordinator"]);
  if ("error" in gate) return gate.error;
  const { client, user } = gate.ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }
  if (!isUuid(body.deployment_id) || !isUuid(body.donation_id)) {
    return seatError("deployment and donation are required", 400);
  }
  const amount = parseRandToCents(body.amount_rand);
  if (amount === null) return seatError("allocation must be a positive rand value", 400);

  const { data, error } = await client
    .from("meysaviour_deployment_funding")
    .insert({
      deployment_id: body.deployment_id,
      donation_id: body.donation_id,
      allocated_cents: amount,
      allocated_by: user.id,
    })
    .select("id,allocated_cents")
    .maybeSingle();
  if (error) return seatError(error.message, 400);
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
