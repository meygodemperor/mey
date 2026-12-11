import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";

const NEXT_STATUS: Record<string, string> = { open: "in progress", "in progress": "fixed" };

/**
 * Agency board mutations:
 *  { action: "create", serviceId, detail }  — report a fault (lands on the board)
 *  { action: "back", serviceId }            — toggle backing a repair (unique per hero)
 *  { action: "advance", reportId }          — move a report open → in progress → fixed
 *    (reporter, or an S/A-rank hero — enforced by RLS + checked here)
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  if (body.action === "create") {
    const detail = String(body.detail ?? "").trim();
    if (detail.length < 3) return NextResponse.json({ error: "Tell the board what is broken." }, { status: 400 });
    const { data: ward } = await sb.from("meyvanguard_wards").select("id").eq("slug", "bellville").maybeSingle();
    if (!ward) return NextResponse.json({ error: "Ward not found." }, { status: 404 });
    const { error } = await sb.from("meyvanguard_reports").insert({
      ward_id: ward.id,
      service_id: typeof body.serviceId === "string" && body.serviceId ? body.serviceId : null,
      hero_id: hero.heroId,
      detail: detail.slice(0, 500),
      status: "open",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "back") {
    const serviceId = String(body.serviceId ?? "");
    if (!serviceId) return NextResponse.json({ error: "Missing service." }, { status: 400 });
    const { data: existing } = await sb
      .from("meyvanguard_report_backs")
      .select("id")
      .eq("service_id", serviceId)
      .eq("hero_id", hero.heroId)
      .maybeSingle();
    if (existing) {
      const { error } = await sb.from("meyvanguard_report_backs").delete().eq("id", existing.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, mine: false });
    }
    const { error } = await sb
      .from("meyvanguard_report_backs")
      .insert({ service_id: serviceId, hero_id: hero.heroId });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, mine: true });
  }

  if (body.action === "advance") {
    const { data: report } = await sb
      .from("meyvanguard_reports")
      .select("id, status, hero_id")
      .eq("id", String(body.reportId ?? ""))
      .maybeSingle();
    if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    const next = NEXT_STATUS[report.status];
    if (!next) return NextResponse.json({ error: "Already fixed." }, { status: 409 });
    const allowed = report.hero_id === hero.heroId || hero.rank === "S" || hero.rank === "A";
    if (!allowed) {
      return NextResponse.json({ error: "Only the reporter or an S/A hero can move this report." }, { status: 403 });
    }
    const { error } = await sb.from("meyvanguard_reports").update({ status: next }).eq("id", report.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, status: next });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
