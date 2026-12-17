import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asString, parseRandToCents } from "@/lib/seat";

const METHODS = ["bank_receipt", "cash", "card", "in_kind"] as const;

/**
 * POST /api/donations — coordinator records a donation onto the public
 * ledger under a donor alias (no donor PII ever lands here). Append-only:
 * there is no edit/delete door anywhere in the app.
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
  const amount = parseRandToCents(body.amount_rand);
  if (amount === null) return seatError("amount must be a positive rand value", 400);
  const donor = asString(body.donor_label, 120).trim();
  if (donor.length < 2) return seatError("a donor alias is needed for the public record", 400);
  const methodRaw = asString(body.method, 20);
  const method = (METHODS as readonly string[]).includes(methodRaw) ? methodRaw : "bank_receipt";

  const { data, error } = await client
    .from("meysaviour_donations")
    .insert({
      donor_label: donor,
      amount_cents: amount,
      method,
      note: asString(body.note, 500),
      recorded_by: user.id,
    })
    .select("id,reference,amount_cents")
    .maybeSingle();
  if (error) return seatError(error.message, 400);
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
