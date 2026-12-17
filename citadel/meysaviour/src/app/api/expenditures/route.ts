import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asString, parseRandToCents, isUuid } from "@/lib/seat";

const CATEGORIES = ["fuel", "food", "medical", "shelter", "transport", "equipment", "fees", "other"] as const;

/**
 * POST /api/expenditures — a seat logs field spend against a deployment.
 * The meysaviour_guard_spend trigger refuses spend past the deployment's
 * funded total, keeping donation -> deployment -> spend traceable.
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
  if (!isUuid(body.deployment_id)) return seatError("a deployment is required", 400);
  const amount = parseRandToCents(body.amount_rand);
  if (amount === null) return seatError("spend must be a positive rand value", 400);
  const catRaw = asString(body.category, 16);
  const category = (CATEGORIES as readonly string[]).includes(catRaw) ? catRaw : "other";

  const { data, error } = await client
    .from("meysaviour_expenditures")
    .insert({
      deployment_id: body.deployment_id,
      amount_cents: amount,
      category,
      description: asString(body.description, 500),
      receipt_ref: asString(body.receipt_ref, 120),
      recorded_by: user.id,
    })
    .select("id,amount_cents")
    .maybeSingle();
  if (error) return seatError(error.message, 400);
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
