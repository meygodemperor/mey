import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";
import { placeStake } from "@/lib/server-mutations";

/**
 * POST /api/stakes { quest_id, side, points } — escrow points from the
 * caller's ledger balance onto a quest outcome. One atomic RPC
 * (balance check + escrow debit + stake row). Points are in-app only.
 *
 * Stake exclusion (mirrored in the RPC under the quest row lock): the
 * quest owner and the quest's accepting hero cannot stake — both are
 * insiders to the outcome. The route pre-check returns a friendly 403;
 * the RPC check is the backstop if this lookup races or is bypassed.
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
  const sb = svc();
  const { data: quest } = await sb
    .from("meyagency_quests")
    .select("owner_id")
    .eq("id", body.quest_id)
    .maybeSingle();
  if (quest?.owner_id === me.profile.id) {
    return NextResponse.json({ error: "quest owner cannot stake on their own quest" }, { status: 403 });
  }
  const { data: myAcceptance } = await sb
    .from("meyagency_acceptances")
    .select("id")
    .eq("quest_id", body.quest_id)
    .eq("hero_id", me.profile.id)
    .in("status", ["active", "submitted", "completed"])
    .maybeSingle();
  if (myAcceptance) {
    return NextResponse.json({ error: "accepting hero cannot stake on a quest they are running" }, { status: 403 });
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
    const status = /cannot stake/i.test(msg) ? 403 : /already|unique|duplicate/i.test(msg) ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
