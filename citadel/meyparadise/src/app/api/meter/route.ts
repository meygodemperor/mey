import { NextResponse } from "next/server";
import { fail, numField, ok, requireSeatApi, strField } from "@/lib/api";

/**
 * POST a manual meter read for a day. The tariff snapshot is the
 * home's current rate at entry time; the day's cost is derived
 * (kwh × tariff) at read time, never stored.
 */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const day = strField(body, "day", 20) || new Date().toISOString().slice(0, 10);
  const kwh = numField(body, "kwh");
  const note = strField(body, "note", 300);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail("Give the meter read a day (YYYY-MM-DD).");
  if (kwh == null || kwh < 0) return fail("Give the meter read in kWh (0 or more).");
  const { data, error } = await svc
    .from("meyparadise_meter_entries")
    .upsert(
      {
        home_id: seat.home.id,
        day,
        kwh,
        tariff_cents_per_kwh: seat.home.tariffCentsPerKwh,
        note,
        recorded_by: seat.profile.id,
      },
      { onConflict: "home_id,day" },
    )
    .select("id, day, kwh")
    .single();
  if (error) return fail(error.message, 500);
  return ok({ meter: data }, 201);
}
