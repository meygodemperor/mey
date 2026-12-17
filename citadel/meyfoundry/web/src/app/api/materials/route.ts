import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionProfile } from "@/lib/session";

/**
 * Stock receipts. The forgemaster-only receive_lot RPC writes the lot
 * and its ledger 'in' row atomically (and re-prices the material's
 * catalogue cost) — the route pre-checks the role for a clean error,
 * the RPC enforces it again inside the transaction.
 */

interface ReceiveBody {
  action: "receive";
  client_op_id?: string;
  material_id?: string;
  lot_code?: string;
  qty?: number;
  unit_cost_cents?: number;
  supplier?: string;
  note?: string;
}

export async function POST(request: Request) {
  const session = await sessionProfile();
  if (!session) {
    return NextResponse.json({ error: "Sign in to work the floor." }, { status: 401 });
  }
  if (session.profile.role !== "forgemaster") {
    return NextResponse.json({ error: "Only a forgemaster receives stock." }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as ReceiveBody | null;
  if (!body || body.action !== "receive" || !body.material_id || !body.lot_code?.trim() || !(Number(body.qty) > 0)) {
    return NextResponse.json({ error: "A receipt needs a material, lot code and quantity." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const { data, error } = await sb.rpc("meyfoundry_receive_lot", {
    p_actor: session.profile.id,
    p_material: body.material_id,
    p_lot_code: body.lot_code.trim(),
    p_qty: body.qty,
    p_unit_cost_cents: Math.max(0, Math.trunc(body.unit_cost_cents ?? 0)),
    p_supplier: body.supplier ?? "",
    p_note: body.note ?? "",
    p_client_op_id: body.client_op_id ?? null,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ lot_id: data });
}
