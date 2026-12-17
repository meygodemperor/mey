"use client";

import { useEffect, useState } from "react";
import { isSevere, weatherLabel, type WeatherSnapshot } from "@/lib/weather";
import { formatDateShort } from "@/lib/format";

/**
 * Per-incident severe-weather card (Open-Meteo via /api/weather).
 * Fails soft: unavailable upstream renders its own quiet state.
 */
export default function WeatherCard({ lat, lng, area }: { lat: number; lng: number; area: string }) {
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
        const json = (await res.json()) as { ok?: boolean; weather?: WeatherSnapshot };
        if (!alive) return;
        if (json.ok && json.weather) {
          setWeather(json.weather);
          setState("ready");
        } else setState("unavailable");
      } catch {
        if (alive) setState("unavailable");
      }
    })();
    return () => {
      alive = false;
    };
  }, [lat, lng]);

  return (
    <div
      className="border p-4"
      style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)", borderRadius: "0.375rem" }}
    >
      <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        Weather — {area}
      </p>
      {state === "loading" ? (
        <p className="mb-0 mt-2 text-sm opacity-70">Checking conditions…</p>
      ) : state === "unavailable" || !weather ? (
        <p className="mb-0 mt-2 text-sm opacity-70">Weather feed unavailable right now — plan from the incident report.</p>
      ) : (
        <div className="mt-2">
          <p className="m-0 text-sm">
            <strong>
              {weather.current.temp_c !== null ? `${Math.round(weather.current.temp_c)}°C` : "—"} ·{" "}
              {weatherLabel(weather.current.code)}
            </strong>{" "}
            · wind {weather.current.wind_kmh !== null ? `${Math.round(weather.current.wind_kmh)} km/h` : "—"}
            {weather.daily[0] && isSevere(weather.daily[0].code, weather.daily[0].precip_mm, weather.current.wind_kmh) ? (
              <span className="ml-2 font-mono text-[0.7rem] font-bold tracking-widest uppercase" style={{ color: "var(--mey-danger)" }}>
                severe coming
              </span>
            ) : null}
          </p>
          <ul className="m-0 mt-2 list-none p-0 text-sm opacity-85">
            {weather.daily.slice(0, 3).map((d) => (
              <li key={d.date} className="flex flex-wrap gap-x-3">
                <span className="font-mono text-xs">{formatDateShort(d.date)}</span>
                <span>{weatherLabel(d.code)}</span>
                <span>
                  {d.min_c !== null ? `${Math.round(d.min_c)}°` : "—"}–{d.max_c !== null ? `${Math.round(d.max_c)}°C` : "—"}
                </span>
                <span>{d.precip_mm !== null ? `${d.precip_mm} mm rain` : ""}</span>
              </li>
            ))}
          </ul>
          <p className="mb-0 mt-1 font-mono text-[0.66rem] uppercase tracking-widest opacity-60">
            Open-Meteo · {weather.timezone}
          </p>
        </div>
      )}
    </div>
  );
}
