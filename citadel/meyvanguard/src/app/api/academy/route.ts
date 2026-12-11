import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

/**
 * Academy progress — Start writes started_at, Complete writes
 * completed_at, sequentially: a module can only start once the one
 * before it is complete (the board derives locked state the same way).
 * Body: { moduleN: "01", action: "start" | "complete" }
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const moduleN = typeof body?.moduleN === "string" ? body.moduleN : "";
  const action = body?.action;
  if (!moduleN || (action !== "start" && action !== "complete")) {
    return NextResponse.json({ error: "Missing module or action." }, { status: 400 });
  }

  const sb = await createServerSupabaseClient();
  const { data: mod } = await sb
    .from("meyvanguard_modules")
    .select("id, sort_order")
    .eq("n", moduleN)
    .maybeSingle();
  if (!mod) return NextResponse.json({ error: "Unknown module." }, { status: 404 });

  if (mod.sort_order > 1) {
    const { data: prev } = await sb
      .from("meyvanguard_modules")
      .select("id")
      .eq("sort_order", mod.sort_order - 1)
      .maybeSingle();
    if (prev) {
      const { data: prevProgress } = await sb
        .from("meyvanguard_module_progress")
        .select("completed_at")
        .eq("hero_id", hero.heroId)
        .eq("module_id", prev.id)
        .maybeSingle();
      if (!prevProgress?.completed_at) {
        return NextResponse.json({ error: "Finish the previous module first — the path unlocks in order." }, { status: 409 });
      }
    }
  }

  const { data: row } = await sb
    .from("meyvanguard_module_progress")
    .select("id, completed_at")
    .eq("hero_id", hero.heroId)
    .eq("module_id", mod.id)
    .maybeSingle();

  if (action === "start") {
    if (!row) {
      const { error } = await sb
        .from("meyvanguard_module_progress")
        .insert({ hero_id: hero.heroId, module_id: mod.id, started_at: new Date().toISOString() });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, state: row?.completed_at ? "done" : "active" });
  }

  // complete: ensure a started row exists, then stamp completion.
  if (!row) {
    const { error } = await sb.from("meyvanguard_module_progress").insert({
      hero_id: hero.heroId,
      module_id: mod.id,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (!row.completed_at) {
    const { error } = await sb
      .from("meyvanguard_module_progress")
      .update({ completed_at: new Date().toISOString() })
      .eq("id", row.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true, state: "done" });
}
