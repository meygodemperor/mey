import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { asInt, asString, isUuid, seatError } from "@/lib/seat";
import type { IncidentKind } from "@/lib/board-types";

const KINDS: IncidentKind[] = ["flood", "storm", "fire", "earthquake", "medical", "shelter", "heat", "other"];

/**
 * POST /api/reports — the public incident report door.
 *
 * Anyone may file; the row always lands as status='reported',
 * source='public' (RLS enforces the same for anon inserts). The offline
 * outbox replays with the same client_report_id; the unique column makes
 * retries idempotent — the stored row is returned, never duplicated.
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }
  const title = asString(body.title, 160).trim();
  if (title.length < 4) return seatError("a short title is needed", 400);
  const kindRaw = asString(body.kind, 20);
  const kind = (KINDS.includes(kindRaw as IncidentKind) ? kindRaw : "other") as IncidentKind;
  const clientReportId = body.client_report_id;
  if (clientReportId !== undefined && clientReportId !== null && !isUuid(clientReportId)) {
    return seatError("bad client_report_id", 400);
  }
  const severity = Math.min(5, Math.max(1, asInt(body.severity, 2)));
  const lat = body.lat === null || body.lat === undefined ? null : Number(body.lat);
  const lng = body.lng === null || body.lng === undefined ? null : Number(body.lng);
  const row = {
    title,
    kind,
    severity,
    area_name: asString(body.area_name, 160),
    summary: asString(body.summary, 2000),
    needs_summary: asString(body.needs_summary, 2000),
    people_affected: Math.max(0, asInt(body.people_affected, 0)),
    reporter_label: asString(body.reporter_label, 120) || "Public report",
    lat: lat !== null && Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : null,
    lng: lng !== null && Number.isFinite(lng) && lng >= -180 && lng <= 180 ? lng : null,
    status: "reported",
    source: "public",
    client_report_id: isUuid(clientReportId) ? clientReportId : null,
  };

  const client = await createServerSupabaseClient();
  const { data, error } = await client
    .from("meysaviour_incidents")
    .insert(row)
    .select("id,code,status")
    .maybeSingle();
  if (error) {
    // Unique client_report_id race (outbox retry): return the stored row.
    if (error.code === "23505" && row.client_report_id) {
      const { data: existing } = await client
        .from("meysaviour_incidents")
        .select("id,code,status")
        .eq("client_report_id", row.client_report_id)
        .maybeSingle();
      if (existing) return NextResponse.json({ ...existing, duplicate: true });
    }
    return seatError(error.message, 400);
  }
  return NextResponse.json({ ...data, duplicate: false }, { status: 201 });
}
