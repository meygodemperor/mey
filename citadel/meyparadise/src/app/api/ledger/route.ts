import { NextResponse } from "next/server";
import { fail, numField, ok, requireSeatApi, strField } from "@/lib/api";

const KINDS = ["energy", "maintenance", "subscription", "supplies", "other"];

/** POST a manual running cost (amount entered in rand, stored as cents). */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const label = strField(body, "label", 200);
  const rand = numField(body, "amountRand");
  const kind = strField(body, "kind", 20) || "other";
  const day = strField(body, "day", 20) || new Date().toISOString().slice(0, 10);
  const note = strField(body, "note", 300);
  if (label.length < 2) return fail("Label the cost.");
  if (rand == null || rand < 0) return fail("Give the amount in rand (0 or more).");
  if (!KINDS.includes(kind)) return fail("Unknown cost kind.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail("Give the cost a day (YYYY-MM-DD).");
  const { data, error } = await svc
    .from("meyparadise_ledger_entries")
    .insert({
      home_id: seat.home.id,
      label,
      amount_cents: Math.round(rand * 100),
      kind,
      day,
      note,
      created_by: seat.profile.id,
    })
    .select("id, label, amount_cents")
    .single();
  if (error) return fail(error.message, 500);
  return ok({ entry: data }, 201);
}
