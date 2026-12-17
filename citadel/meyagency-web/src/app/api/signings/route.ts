import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/**
 * POST /api/signings { hero_id, note?, action }
 * action=sign: the caller (agency seat) signs a hero (pending row).
 * action=accept: the hero accepts a pending signing (status→signed).
 * action=release: either side releases a signing.
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to manage signings" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    hero_id?: string;
    agency_id?: string;
    note?: string;
    action?: string;
  };
  const action = body.action ?? "sign";

  if (action === "accept" || action === "release") {
    const agencyId = body.agency_id ?? "";
    if (!agencyId) return NextResponse.json({ error: "agency_id is required" }, { status: 400 });
    const { data: existing } = await svc()
      .from("meyagency_signings")
      .select("id,agency_id,hero_id,status")
      .eq("agency_id", agencyId)
      .eq("hero_id", me.profile.id)
      .maybeSingle();
    if (!existing) return NextResponse.json({ error: "signing not found" }, { status: 404 });
    const next = action === "accept" ? "signed" : "released";
    const { error } = await svc()
      .from("meyagency_signings")
      .update({ status: next })
      .eq("id", existing.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: next });
  }

  const heroId = body.hero_id ?? "";
  if (!heroId || heroId === me.profile.id) {
    return NextResponse.json({ error: "choose a hero to sign" }, { status: 400 });
  }
  const { data, error } = await svc()
    .from("meyagency_signings")
    .insert({
      agency_id: me.profile.id,
      hero_id: heroId,
      note: (body.note ?? "").trim().slice(0, 300),
      status: "pending",
    })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "this hero already has a signing with you" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, signing: data });
}
