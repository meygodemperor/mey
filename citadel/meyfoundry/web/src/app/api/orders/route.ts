import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionProfile } from "@/lib/session";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/board-types";

/**
 * Order mutations. Create and advance both land through the atomic
 * RPCs (create_order / advance_order): the server session proves the
 * actor, the RPC re-checks profile + role and moves ledger rows in
 * the same transaction as the status flip. Offline ops replay with
 * their client_op_id — the RPC returns the current state unchanged.
 */

interface CreateBody {
  action: "create";
  client_op_id?: string;
  title?: string;
  item_id?: string | null;
  hero_profile_id?: string | null;
  on_behalf?: boolean;
  note?: string;
  lines?: { material_id?: string; qty?: number; lot_id?: string | null }[];
}

interface AdvanceBody {
  action: "advance";
  order_id?: string;
  to?: string;
  client_op_id?: string;
  note?: string;
}

export async function POST(request: Request) {
  const session = await sessionProfile();
  if (!session) {
    return NextResponse.json({ error: "Sign in to work the floor." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as CreateBody | AdvanceBody | null;
  if (!body || (body.action !== "create" && body.action !== "advance")) {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  if (body.action === "create") {
    const lines = (body.lines ?? []).filter(
      (l) => typeof l.material_id === "string" && Number(l.qty) > 0,
    );
    if (!body.title?.trim() || lines.length === 0) {
      return NextResponse.json(
        { error: "An order needs a title and at least one material line." },
        { status: 400 },
      );
    }
    const { data, error } = await sb.rpc("meyfoundry_create_order", {
      p_actor: session.profile.id,
      p_hero: body.hero_profile_id ?? session.profile.id,
      p_item: body.item_id ?? null,
      p_title: body.title.trim(),
      p_lines: lines.map((l) => ({
        material_id: l.material_id,
        qty: l.qty,
        lot_id: l.lot_id ?? null,
      })),
      p_client_op_id: body.client_op_id ?? null,
      p_note: body.note ?? "",
      p_on_behalf: Boolean(body.on_behalf),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ id: data });
  }

  const { order_id, to, client_op_id, note } = body;
  if (!order_id || !to || !(ORDER_STATUSES as string[]).includes(to)) {
    return NextResponse.json({ error: "Pick a valid next status." }, { status: 400 });
  }
  const { data, error } = await sb.rpc("meyfoundry_advance_order", {
    p_order_id: order_id,
    p_to: to as OrderStatus,
    p_actor: session.profile.id,
    p_client_op_id: client_op_id ?? null,
    p_note: note ?? "",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ status: data });
}
