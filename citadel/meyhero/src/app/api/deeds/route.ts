import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { DEFAULT_QUORUM, HP_MAX, HP_MIN } from "@/lib/rank";
import { notify, verifyIfQuorum } from "@/lib/server-mutations";
import { sessionHero, svc } from "@/lib/session";

/**
 * Deed mutations:
 *  { action: "log", client_op_id, title, body, place, tags, hp,
 *    photo_url?, photo_credit?, photo_source?, commons_query? }
 *      → pending deed authored by the signed-in hero. Idempotent on
 *        client_op_id (offline outbox replays never double-log).
 *  { action: "attest", client_op_id?, deed_id }
 *      → distinct-neighbour attestation (never the author, one per hero);
 *        at quorum the deed verifies and points mint into the ledger
 *        (verifyIfQuorum — replay-safe via mint-once index).
 */
export async function POST(request: NextRequest) {
  const session = await sessionHero();
  if (!session) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const hero = session.hero;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }

  if (body.action === "log") {
    const title = String(body.title ?? "").trim();
    if (title.length < 3) {
      return NextResponse.json({ error: "Name the deed — three characters at least." }, { status: 400 });
    }
    const hpRaw = Number(body.hp ?? 30);
    const hp = Number.isFinite(hpRaw) ? Math.min(HP_MAX, Math.max(HP_MIN, Math.round(hpRaw))) : 30;
    const tags = Array.isArray(body.tags)
      ? (body.tags as unknown[]).map((t) => String(t).trim().slice(0, 24)).filter(Boolean).slice(0, 6)
      : [];
    const clientOpId = typeof body.client_op_id === "string" ? body.client_op_id : null;
    const payload = {
      author_id: hero.id,
      title: title.slice(0, 200),
      body: String(body.body ?? "").trim().slice(0, 1000),
      place: String(body.place ?? "").trim().slice(0, 80),
      tags,
      hp_proposed: hp,
      quorum: DEFAULT_QUORUM,
      status: "pending" as const,
      photo_url: typeof body.photo_url === "string" && body.photo_url ? body.photo_url.slice(0, 600) : null,
      photo_credit: String(body.photo_credit ?? "").slice(0, 200),
      photo_source: body.photo_source === "upload" ? "upload" : "commons",
      commons_query: String(body.commons_query ?? title).trim().slice(0, 120),
      client_op_id: clientOpId,
    };
    // Session client (own-row RLS insert) — idempotent replay returns the
    // existing row instead of erroring.
    const sb = await createServerSupabaseClient();
    const { data: created, error } = await sb
      .from("meyhero_deeds")
      .insert(payload)
      .select("id")
      .maybeSingle();
    if (error) {
      if (clientOpId && (error.code === "23505" || error.message.includes("client_op_id"))) {
        const { data: existing } = await svc()
          .from("meyhero_deeds")
          .select("id")
          .eq("client_op_id", clientOpId)
          .maybeSingle();
        if (existing) return NextResponse.json({ ok: true, id: existing.id, replayed: true });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, id: created?.id ?? null, points: hp });
  }

  if (body.action === "attest") {
    const deedId = String(body.deed_id ?? "");
    if (!deedId) return NextResponse.json({ error: "Missing deed." }, { status: 400 });
    const { data: deed } = await svc()
      .from("meyhero_deeds")
      .select("id, author_id, title, quorum, status")
      .eq("id", deedId)
      .maybeSingle();
    if (!deed) return NextResponse.json({ error: "Unknown deed." }, { status: 404 });
    if (deed.author_id === hero.id) {
      return NextResponse.json(
        { error: "Neighbours attest your deeds — you can't attest your own." },
        { status: 403 },
      );
    }
    if (deed.status !== "pending") {
      return NextResponse.json({ error: "That deed is already settled." }, { status: 409 });
    }
    const { error: insertError } = await svc()
      .from("meyhero_attestations")
      .insert({ deed_id: deed.id, hero_id: hero.id });
    const already = !!insertError && (insertError.code === "23505" || insertError.message.includes("already") || insertError.message.includes("duplicate"));
    if (insertError && !already) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }
    if (!already) {
      await notify(
        deed.author_id,
        "deed-attested",
        `${hero.display_name} attested “${deed.title}”.`,
        "/feed",
        hero.id,
      );
    }
    const { verified, minted } = await verifyIfQuorum(deed.id);
    const { count } = await svc()
      .from("meyhero_attestations")
      .select("id", { count: "exact", head: true })
      .eq("deed_id", deed.id);
    return NextResponse.json({
      ok: true,
      attests: count ?? 0,
      quorum: deed.quorum,
      verified,
      minted,
      alreadyAttested: already,
    });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
