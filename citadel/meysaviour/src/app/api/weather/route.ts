import { NextResponse, type NextRequest } from "next/server";
import { fetchWeather } from "@/lib/weather";

/**
 * GET /api/weather?lat=&lng= — severe-weather card per incident area.
 * Fail-soft by contract: an upstream outage answers { ok:false } with
 * 200 so the board renders its own unavailable state, never an error page.
 */
export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get("lat"));
  const lng = Number(request.nextUrl.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ ok: false, error: "bad coordinates" });
  }
  const weather = await fetchWeather(lat, lng);
  if (!weather) return NextResponse.json({ ok: false, error: "weather unavailable" });
  return NextResponse.json({ ok: true, weather });
}
