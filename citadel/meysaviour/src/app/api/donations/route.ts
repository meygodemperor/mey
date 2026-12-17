import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asString, parseRandToCents } from "@/lib/seat";

const METHODS = ["bank_receipt", "cash", "card", "in_kind"] as const;

/**
 * Donor-alias shape gate (v1 honesty rule): the ledger is public, so the
 * label must be an alias or organisation-style label — never a person's
 * full name, email, or phone number. Pragmatic shape checks with
 * helpful errors; coordinators can always rephrase ("J. Smith family
 * collection", "Harbourview staff").
 */
export function donorAliasError(raw: string): string | null {
  const v = raw.trim().replace(/\s+/g, " ");
  if (v.length < 3) {
    return "Donor alias is too short — use an organisation or collection label (at least 3 characters), e.g. “Harbourview staff collection”.";
  }
  if (v.length > 60) {
    return "Donor alias is too long (60 characters max) — shorten it to an alias or organisation label; details belong in the note field.";
  }
  if (v.includes("@") || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(v)) {
    return "That looks like an email address. Donor contact details never go on the public ledger — use an alias instead.";
  }
  if (v.replace(/[^\d]/g, "").length >= 7) {
    return "That looks like a phone number. Donor contact details never go on the public ledger — use an alias instead.";
  }
  const words = v.split(" ");
  if (words.length === 2 && words.every((w) => /^[A-Z][a-z]+$/.test(w))) {
    return "That looks like a person's full name. Use an alias or organisation label instead (e.g. “Smith family collection” or “Harbourview staff”).";
  }
  return null;
}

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
  const donor = asString(body.donor_label, 120).trim().replace(/\s+/g, " ");
  const aliasErr = donorAliasError(donor);
  if (aliasErr) return seatError(aliasErr, 400);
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
