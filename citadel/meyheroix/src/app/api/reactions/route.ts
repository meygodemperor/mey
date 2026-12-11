import { NextResponse, type NextRequest } from "next/server";
import { mint, notify, retractMint, sessionHero, svc } from "@/lib/server-mutations";
import { INSPIRED_POINTS, SUPPORT_POINTS } from "@/lib/impact";
import type { ReactionKind } from "@/lib/types";

/**
 * POST /api/reactions — Support / Inspired, the only applause in MeyHeroix.
 * Toggling on inserts the reaction, mints 2/1 impact to the deed's hero and
 * notifies them; toggling off retracts both. Idempotent under outbox retries.
 */
export async function POST(request: NextRequest) {
  const who = await sessionHero();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const deedId = String(body.deed_id ?? "");
  const kind = String(body.kind ?? "") as ReactionKind;
  const on = body.on === true;
  if (!/^[0-9a-f-]{36}$/i.test(deedId) || (kind !== "support" && kind !== "inspired")) {
    return NextResponse.json({ error: "bad deed_id/kind" }, { status: 400 });
  }
  const sb = svc();
  const { data: deed } = await sb
    .from("meyheroix_deeds")
    .select("id,hero_id,title")
    .eq("id", deedId)
    .maybeSingle();
  if (!deed) return NextResponse.json({ error: "deed not found" }, { status: 404 });
  const deedRow = deed as { id: string; hero_id: string; title: string };
  const points = kind === "support" ? SUPPORT_POINTS : INSPIRED_POINTS;
  const ledgerKind = kind === "support" ? "support_received" : "inspired_received";

  if (on) {
    const { error } = await sb.from("meyheroix_deed_reactions").upsert(
      { deed_id: deedId, actor_id: who.hero.id, kind },
      { onConflict: "deed_id,actor_id,kind", ignoreDuplicates: true },
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (deedRow.hero_id !== who.hero.id) {
      await mint(
        deedRow.hero_id,
        ledgerKind,
        points,
        "deed",
        deedId,
        who.hero.id,
        `${kind === "support" ? "Supported" : "Inspired by"}: ${deedRow.title}`,
      );
      await notify(
        deedRow.hero_id,
        kind,
        kind === "support"
          ? `${who.hero.display_name} supported your deed`
          : `${who.hero.display_name} was inspired by your deed`,
        `"${deedRow.title}" — +${points} impact minted to your Hero Card.`,
        "deed",
        deedId,
      );
    }
  } else {
    await sb
      .from("meyheroix_deed_reactions")
      .delete()
      .eq("deed_id", deedId)
      .eq("actor_id", who.hero.id)
      .eq("kind", kind);
    await retractMint(deedRow.hero_id, ledgerKind, "deed", deedId, who.hero.id);
  }
  return NextResponse.json({ ok: true, deed_id: deedId, kind, on });
}
