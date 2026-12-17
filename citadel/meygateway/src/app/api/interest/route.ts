import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@meymatrix/supabase/server";
import { ENTERPRISES } from "@/lib/enterprises";
import { AMOUNT_BANDS } from "@/lib/bands";

/**
 * POST /api/interest — founding-pool interest signup.
 *
 * Server-side on purpose: the browser client rides on whatever Mey
 * session cookie the visitor already holds for this Supabase project,
 * and an authenticated role has no insert policy on the signups table
 * (anon-insert only, by design). The handler validates strictly, then
 * writes with the service client — the table's RLS still stands behind
 * it (anon insert works over raw REST, no public read exists).
 */

const ELEMENTS = new Set(ENTERPRISES.map((e) => e.element));
const BANDS = new Set(AMOUNT_BANDS.map((b) => b.value));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;

  const email = typeof input.email === "string" ? input.email.trim() : "";
  const enterprise =
    typeof input.enterprise === "string" && input.enterprise !== ""
      ? input.enterprise
      : null;
  const amountBand = typeof input.amount_band === "string" ? input.amount_band : "";
  const note =
    typeof input.note === "string" && input.note.trim() !== ""
      ? input.note.trim().slice(0, 1000)
      : null;

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (enterprise !== null && !ELEMENTS.has(enterprise as never)) {
    return NextResponse.json({ error: "Unknown enterprise." }, { status: 400 });
  }
  if (!BANDS.has(amountBand as never)) {
    return NextResponse.json({ error: "Unknown amount band." }, { status: 400 });
  }

  try {
    const client = createServiceSupabaseClient();
    const { error } = await client.from("meygateway_interest_signups").insert({
      email,
      enterprise,
      amount_band: amountBand,
      note,
    });
    if (error) throw error;
  } catch {
    return NextResponse.json(
      { error: "The signup could not be saved. Try again shortly." },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
