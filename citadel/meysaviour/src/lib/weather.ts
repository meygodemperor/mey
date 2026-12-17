/**
 * Open-Meteo severe-weather client (server-only).
 *
 * Verified live 2026-12-17: the forecast endpoint answers keyless with
 * current=temperature_2m,weather_code,wind_speed_10m plus
 * daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum
 * and timezone=auto. (An explicit "Africa/Cape_Town" timezone 400s the
 * whole query — one bad param poisons the request; timezone=auto is the
 * known-good form.) Every call fails soft to null: the incident card
 * shows its own unavailable state rather than guessing weather.
 */
export interface WeatherSnapshot {
  timezone: string;
  current: { temp_c: number | null; code: number | null; wind_kmh: number | null; time: string | null };
  daily: { date: string; code: number | null; max_c: number | null; min_c: number | null; precip_mm: number | null }[];
  fetched_at: string;
}

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

export async function fetchWeather(lat: number, lng: number): Promise<WeatherSnapshot | null> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&timezone=auto&forecast_days=5`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
    if (!res.ok) return null;
    const j = (await res.json()) as Record<string, unknown>;
    const cur = (j.current ?? {}) as Record<string, unknown>;
    const daily = (j.daily ?? {}) as Record<string, unknown>;
    const times = Array.isArray(daily.time) ? (daily.time as string[]) : [];
    const codes = Array.isArray(daily.weather_code) ? (daily.weather_code as unknown[]) : [];
    const maxs = Array.isArray(daily.temperature_2m_max) ? (daily.temperature_2m_max as unknown[]) : [];
    const mins = Array.isArray(daily.temperature_2m_min) ? (daily.temperature_2m_min as unknown[]) : [];
    const precs = Array.isArray(daily.precipitation_sum) ? (daily.precipitation_sum as unknown[]) : [];
    return {
      timezone: typeof j.timezone === "string" ? j.timezone : "auto",
      current: {
        temp_c: num(cur.temperature_2m),
        code: num(cur.weather_code),
        wind_kmh: num(cur.wind_speed_10m),
        time: typeof cur.time === "string" ? cur.time : null,
      },
      daily: times.map((date, i) => ({
        date,
        code: num(codes[i]),
        max_c: num(maxs[i]),
        min_c: num(mins[i]),
        precip_mm: num(precs[i]),
      })),
      fetched_at: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/** WMO weather-code short label (operational, never sensational). */
export function weatherLabel(code: number | null): string {
  if (code === null) return "conditions unknown";
  if (code === 0) return "clear";
  if (code <= 2) return "partly cloudy";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code >= 61 && code <= 67) return "rain";
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 80 && code <= 82) return "rain showers";
  if (code >= 85 && code <= 86) return "snow showers";
  if (code >= 95) return "thunderstorms";
  return "settled";
}

export function isSevere(code: number | null, precipMm: number | null, windKmh: number | null): boolean {
  if (code !== null && code >= 65 && code <= 67) return true;
  if (code !== null && code >= 80) return true;
  if (code !== null && code >= 95) return true;
  if (precipMm !== null && precipMm >= 20) return true;
  if (windKmh !== null && windKmh >= 60) return true;
  return false;
}
