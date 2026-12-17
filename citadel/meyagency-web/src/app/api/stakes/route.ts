import { NextResponse } from "next/server";
import { sessionProfile } from "@/lib/session";
import { placeStake } from "@/lib/server-mutations";

/**
 * POST /api/stakes { quest_id, side, points } — escrow points from the
 * caller's ledger balance onto a quest outcome. One atomic RPC
 * (balance check + escrow debit + stake row). Points are in-app only.
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to stake points" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    quest_id?: string;
    side?: string;
    points?: number;
    client_op_id?: string;
  };
  const side = body.side === "completed" || body.side === "failed" ? body.side : null;
  const points = Math.trunc(body.points ?? 0);
  if (!body.quest_id || !side || !(points >= 1)) {
    return NextResponse.json({ error: "quest_id, side and a positive points amount are required" }, { status: 400 });
  }
  try {
    const result = await placeStake({
      profileId: me.profile.id,
      questId: body.quest_id,
      side,
      points,
      clientOpId: body.client_op_id ?? crypto.randomUUID(),
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "stake failed";
    const status = /already|unique|duplicate/i.test(msg) ? 409 : /insufficient/i.test(msg) ? 400 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
