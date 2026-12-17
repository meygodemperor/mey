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

interface ReturnBody {
  action: "return";
  order_id?: string;
  reason?: string;
  client_op_id?: string;
  lines?: { material_id?: string; qty?: number }[];
}

export async function POST(request: Request) {
  const session = await sessionProfile();
  if (!session) {
    return NextResponse.json({ error: "Sign in to work the floor." }, { status: 401 });
  }
  const parsed = (await request.json().catch(() => null)) as ReceiveBody | ReturnBody | null;
  if (parsed?.action === "return") {
    // Return stock: the order's hero or a forgemaster (RPC re-checks);
    // ledger 'return' rows raise on-hand, reason attribution-stamped.
    const lines = (parsed.lines ?? []).filter(
      (l) => typeof l.material_id === "string" && Number(l.qty) > 0,
    );
    if (!parsed.order_id || lines.length === 0) {
      return NextResponse.json({ error: "A return needs an order and quantities." }, { status: 400 });
    }
    const sb = await createServerSupabaseClient();
    const { data, error } = await sb.rpc("meyfoundry_return_stock", {
      p_order: parsed.order_id,
      p_actor: session.profile.id,
      p_lines: lines.map((l) => ({ material_id: l.material_id, qty: l.qty })),
      p_reason: parsed.reason ?? "",
      p_client_op_id: parsed.client_op_id ?? null,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ rows: data });
  }
  if (session.profile.role !== "forgemaster") {
    return NextResponse.json({ error: "Only a forgemaster receives stock." }, { status: 403 });
  }
  const body = parsed as ReceiveBody | null;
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
