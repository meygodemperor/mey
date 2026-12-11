import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { notify } from "@/lib/notify";

/**
 * Agency board mutations — a real status machine:
 *  reported → triaged → in-progress → resolved
 *  resolved → reported   (reopen, reporter only)
 * Every transition is attribution-stamped (last_actor + event log).
 *
 *  { action: "create", serviceId?, wardId?, detail, photoPath? }
 *  { action: "back", serviceId? | reportId? }        — toggle endorsement
 *  { action: "transition", reportId, to }            — machine-checked
 *  { action: "advance", reportId }                   — legacy forward step
 */

const ALLOWED: Record<string, string[]> = {
  reported: ["triaged"],
  triaged: ["in-progress"],
  "in-progress": ["resolved"],
  resolved: ["reported"],
};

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
    let wardId: string | null = typeof body.wardId === "string" && body.wardId ? body.wardId : null;
    let serviceId: string | null = typeof body.serviceId === "string" && body.serviceId ? body.serviceId : null;
    if (serviceId) {
      const { data: svc } = await sb.from("meyvanguard_services").select("id, ward_id").eq("id", serviceId).maybeSingle();
      if (!svc) return NextResponse.json({ error: "Unknown service." }, { status: 400 });
      if (wardId && svc.ward_id !== wardId) serviceId = null;
      else wardId = svc.ward_id;
    }
    if (!wardId) wardId = hero.wardId;
    if (!wardId) {
      const { data: ward } = await sb.from("meyvanguard_wards").select("id").eq("slug", "bellville").maybeSingle();
      wardId = ward?.id ?? null;
    }
    if (!wardId) return NextResponse.json({ error: "Ward not found." }, { status: 404 });
    const photoPath = typeof body.photoPath === "string" && body.photoPath ? body.photoPath.slice(0, 300) : null;
    const { data: created, error } = await sb.from("meyvanguard_reports").insert({
      ward_id: wardId,
      service_id: serviceId,
      hero_id: hero.heroId,
      detail: detail.slice(0, 500),
      status: "reported",
      photo_path: photoPath,
      last_actor_hero_id: hero.heroId,
      last_actor_at: new Date().toISOString(),
    }).select("id").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "That didn't land on the board." }, { status: 400 });
    await sb.from("meyvanguard_report_events").insert({
      report_id: created.id, from_status: null, to_status: "reported", hero_id: hero.heroId,
    });
    return NextResponse.json({ ok: true, id: created.id });
  }

  if (body.action === "back") {
    const serviceId = typeof body.serviceId === "string" && body.serviceId ? body.serviceId : null;
    const reportId = typeof body.reportId === "string" && body.reportId ? body.reportId : null;
    if (!serviceId && !reportId) return NextResponse.json({ error: "Missing repair to back." }, { status: 400 });
    const matchCol = reportId ? "report_id" : "service_id";
    const matchVal = reportId ?? serviceId;
    const { data: existing } = await sb
      .from("meyvanguard_report_backs")
      .select("id")
      .eq(matchCol, matchVal as string)
      .eq("hero_id", hero.heroId)
      .maybeSingle();
    if (existing) {
      const { error } = await sb.from("meyvanguard_report_backs").delete().eq("id", existing.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, mine: false });
    }
    const { error } = await sb.from("meyvanguard_report_backs").insert({
      service_id: serviceId, report_id: reportId, hero_id: hero.heroId,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (reportId) {
      const { data: report } = await sb.from("meyvanguard_reports").select("hero_id, detail").eq("id", reportId).maybeSingle();
      if (report && report.hero_id !== hero.heroId) {
        await notify(report.hero_id, "report-back", `${hero.displayName} backed your repair: “${report.detail.slice(0, 80)}”.`, "/agency", hero.heroId);
      }
    }
    return NextResponse.json({ ok: true, mine: true });
  }

  if (body.action === "transition" || body.action === "advance") {
    const { data: report } = await sb
      .from("meyvanguard_reports")
      .select("id, status, hero_id, detail, ward_id")
      .eq("id", String(body.reportId ?? ""))
      .maybeSingle();
    if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    const to = body.action === "advance"
      ? (ALLOWED[report.status]?.[0] ?? null)
      : String(body.to ?? "");
    if (!to || !(ALLOWED[report.status] ?? []).includes(to)) {
      return NextResponse.json({
        error: `Can't move ${report.status} → ${to || "∅"}. The board walks reported → triaged → in-progress → resolved.`,
      }, { status: 409 });
    }
    if (to === "reported" && report.hero_id !== hero.heroId) {
      return NextResponse.json({ error: "Only the reporter can reopen a resolved report." }, { status: 403 });
    }
    const from = report.status;
    const stamp = new Date().toISOString();
    const { error } = await sb.from("meyvanguard_reports").update({
      status: to, last_actor_hero_id: hero.heroId, last_actor_at: stamp,
    }).eq("id", report.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await sb.from("meyvanguard_report_events").insert({
      report_id: report.id, from_status: from, to_status: to, hero_id: hero.heroId,
    });
    if (report.hero_id !== hero.heroId) {
      const label = to === "reported" ? "reopened" : `moved ${from} → ${to}`;
      await notify(report.hero_id, "report-status", `Your report ${label} by ${hero.displayName}: “${report.detail.slice(0, 80)}”.`, "/agency", hero.heroId);
    }
    return NextResponse.json({ ok: true, status: to });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
