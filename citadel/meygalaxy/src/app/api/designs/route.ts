import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/designs — the only door for design mutations.
 * Actions: create | revise (copy composition, revision+1) | set-qty
 * (absolute quantity; 0 removes the line — offline-replay safe) | status.
 */
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const action = String(body.action ?? "");

  if (action === "create") {
    const name = String(body.name ?? "").trim();
    if (!name || name.length > 120) return NextResponse.json({ error: "name required" }, { status: 400 });
    const { data, error } = await session
      .from("meygalaxy_designs")
      .insert({
        owner_id: auth.user.id,
        name,
        revision: 1,
        status: "draft",
        summary: String(body.summary ?? "").trim().slice(0, 2000),
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ design: data });
  }

  if (action === "revise") {
    const fromId = String(body.from_id ?? "");
    if (!UUID_RE.test(fromId)) return NextResponse.json({ error: "bad from_id" }, { status: 400 });
    const { data: src } = await session.from("meygalaxy_designs").select("*").eq("id", fromId).maybeSingle();
    if (!src) return NextResponse.json({ error: "design not found" }, { status: 404 });
    const { data: siblings } = await session
      .from("meygalaxy_designs")
      .select("revision")
      .eq("name", src.name)
      .eq("owner_id", auth.user.id);
    const nextRev = Math.max(0, ...(siblings ?? []).map((s) => s.revision as number)) + 1;
    const { data: created, error } = await session
      .from("meygalaxy_designs")
      .insert({
        owner_id: auth.user.id,
        name: src.name,
        revision: nextRev,
        parent_id: fromId,
        status: "draft",
        summary: String(src.summary ?? ""),
      })
      .select("*")
      .single();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 400 });
    const { data: lines } = await session
      .from("meygalaxy_design_parts")
      .select("part_id,qty")
      .eq("design_id", fromId);
    if (lines?.length) {
      const { error: copyErr } = await session.from("meygalaxy_design_parts").insert(
        lines.map((l) => ({ owner_id: auth.user.id, design_id: created.id, part_id: l.part_id, qty: l.qty })),
      );
      if (copyErr) return NextResponse.json({ error: copyErr.message }, { status: 400 });
    }
    return NextResponse.json({ design: created });
  }

  if (action === "set-qty") {
    const designId = String(body.design_id ?? "");
    const partId = String(body.part_id ?? "");
    const qty = Math.trunc(Number(body.qty));
    if (!UUID_RE.test(designId) || !UUID_RE.test(partId) || !Number.isFinite(qty) || qty < 0 || qty > 999) {
      return NextResponse.json({ error: "bad set-qty" }, { status: 400 });
    }
    const { data: design } = await session.from("meygalaxy_designs").select("id").eq("id", designId).maybeSingle();
    if (!design) return NextResponse.json({ error: "design not found" }, { status: 404 });
    if (qty === 0) {
      const { error } = await session
        .from("meygalaxy_design_parts")
        .delete()
        .eq("design_id", designId)
        .eq("part_id", partId);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }
    const { error } = await session.from("meygalaxy_design_parts").upsert(
      { owner_id: auth.user.id, design_id: designId, part_id: partId, qty },
      { onConflict: "design_id,part_id" },
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (action === "status") {
    const designId = String(body.design_id ?? "");
    const status = String(body.status ?? "");
    if (!UUID_RE.test(designId) || (status !== "draft" && status !== "review")) {
      return NextResponse.json({ error: "bad status" }, { status: 400 });
    }
    const { error } = await session
      .from("meygalaxy_designs")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", designId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
