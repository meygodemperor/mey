import { NextResponse, type NextRequest } from "next/server";
import type { Choice } from "@meymatrix/gov";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

/**
 * Personal AI proxy config (PLAN §8.3) — your rule-based delegate.
 *  { action: "set-enabled", enabled }
 *  { action: "set-values", valuesText }
 *  { action: "set-positions", positions: {topic: choice} }
 *  { action: "approve-suggestion", index }   → applies + clears it
 *  { action: "dismiss-suggestion", index }
 * The proxy row is keyed by a deterministic slug so upserts are idempotent.
 */

type Suggestion = { topic: string; choice: Choice; basedOn: number };

async function loadRow(sb: Awaited<ReturnType<typeof createServerSupabaseClient>>, heroId: string, displayName: string) {
  const slug = `own-${heroId.slice(0, 8)}`;
  const { data } = await sb.from("meyvanguard_ai_proxies").select("*").eq("slug", slug).maybeSingle();
  if (data) return data;
  const { data: created, error } = await sb.from("meyvanguard_ai_proxies").insert({
    slug,
    label: `${displayName}'s proxy`,
    description: "A personal rule-based delegate — votes only from recorded positions, abstains otherwise.",
    owner_hero_id: heroId,
    enabled: false,
    values_text: "",
    topic_positions: {},
    suggestions: [],
  }).select("*").maybeSingle();
  if (error || !created) throw new Error(error?.message ?? "Proxy row didn't create.");
  return created;
}

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  let row: Awaited<ReturnType<typeof loadRow>>;
  try {
    row = await loadRow(sb, hero.heroId, hero.displayName);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Proxy unavailable." }, { status: 400 });
  }

  if (body.action === "set-enabled") {
    const { error } = await sb.from("meyvanguard_ai_proxies").update({ enabled: !!body.enabled }).eq("slug", row.slug);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }
  if (body.action === "set-values") {
    const { error } = await sb.from("meyvanguard_ai_proxies")
      .update({ values_text: String(body.valuesText ?? "").trim().slice(0, 1000) }).eq("slug", row.slug);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }
  if (body.action === "set-positions") {
    const raw = (body.positions ?? {}) as Record<string, unknown>;
    const positions: Record<string, Choice> = {};
    for (const [topic, choice] of Object.entries(raw)) {
      const t = topic.trim().toLowerCase().slice(0, 40);
      if (!t) continue;
      if (choice === "for" || choice === "against" || choice === "abstain") positions[t] = choice;
    }
    const { error } = await sb.from("meyvanguard_ai_proxies").update({ topic_positions: positions }).eq("slug", row.slug);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true, positions });
  }
  if (body.action === "approve-suggestion" || body.action === "dismiss-suggestion") {
    const index = Number(body.index);
    const suggestions = Array.isArray(row.suggestions) ? (row.suggestions as Suggestion[]) : [];
    const hit = suggestions[index];
    if (!hit) return NextResponse.json({ error: "That suggestion is gone." }, { status: 404 });
    suggestions.splice(index, 1);
    const patch: Record<string, unknown> = { suggestions };
    if (body.action === "approve-suggestion") {
      const positions = { ...((row.topic_positions ?? {}) as Record<string, Choice>), [hit.topic]: hit.choice };
      patch.topic_positions = positions;
    }
    const { error } = await sb.from("meyvanguard_ai_proxies").update(patch).eq("slug", row.slug);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
