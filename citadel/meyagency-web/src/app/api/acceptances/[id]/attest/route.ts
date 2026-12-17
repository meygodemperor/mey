import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";
import { completeAndSettleIfQuorum } from "@/lib/server-mutations";

/**
 * POST /api/acceptances/:id/attest { kind: "owner" | "participant" }
 * Completion proof = quorum 2: the quest owner's attest PLUS the
 * participant's own confirm. The unique(acceptance_id, kind) row makes
 * repeat attestations idempotent; the moment both kinds stand, the
 * acceptance completes and the market settles (mint + payouts, RPCs).
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to attest" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { kind?: string };
  const kind = body.kind === "owner" || body.kind === "participant" ? body.kind : null;
  if (!kind) return NextResponse.json({ error: "kind must be owner or participant" }, { status: 400 });

  const { data: acc } = await svc()
    .from("meyagency_acceptances")
    .select("id,quest_id,hero_id,status")
    .eq("id", id)
    .maybeSingle();
  if (!acc) return NextResponse.json({ error: "acceptance not found" }, { status: 404 });
  const { data: quest } = await svc()
    .from("meyagency_quests")
    .select("id,owner_id")
    .eq("id", acc.quest_id)
    .maybeSingle();
  if (!quest) return NextResponse.json({ error: "quest not found" }, { status: 404 });

  if (kind === "participant" && acc.hero_id !== me.profile.id) {
    return NextResponse.json({ error: "participant confirm must come from the accepted hero" }, { status: 403 });
  }
  if (kind === "owner" && quest.owner_id !== me.profile.id) {
    return NextResponse.json({ error: "owner attest must come from the quest owner" }, { status: 403 });
  }

  const { error } = await svc().from("meyagency_attestations").insert({
    acceptance_id: id,
    attester_id: me.profile.id,
    kind,
  });
  // 23505 = this kind already attested (idempotent replay) — proceed to
  // the quorum check anyway; it returns the settled state.
  if (error && error.code !== "23505") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  try {
    const { completed, settled } = await completeAndSettleIfQuorum(id, me.profile.id);
    return NextResponse.json({ ok: true, completed, settled });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "attestation recorded but completion failed" },
      { status: 500 },
    );
  }
}
