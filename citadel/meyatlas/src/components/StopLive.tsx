"use client";

/**
 * StopLive — the live instruments for one stop: Open-Meteo weather now
 * + the next days at this pin, and the top Wikimedia Commons photo of
 * the place. Each source fails soft to its own "unavailable" plate.
 */
import { useEffect, useState } from "react";
import { fetchPhotos, fetchWeather, type CommonsPhoto, type WeatherNow } from "@/lib/places";
import { formatDay } from "@/lib/format";

export default function StopLive({ name, lat, lng }: { name: string; lat: number; lng: number }) {
  const [weather, setWeather] = useState<WeatherNow | null>(null);
  const [weatherDown, setWeatherDown] = useState(false);
  const [photo, setPhoto] = useState<CommonsPhoto | null>(null);
  const [photoDown, setPhotoDown] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchWeather(lat, lng, ctrl.signal)
      .then(setWeather)
      .catch(() => {
        if (!ctrl.signal.aborted) setWeatherDown(true);
      });
    fetchPhotos(name, 1, ctrl.signal)
      .then((rows) => setPhoto(rows[0] ?? null))
      .catch(() => {
        if (!ctrl.signal.aborted) setPhotoDown(true);
      });
    return () => ctrl.abort();
  }, [name, lat, lng]);

  return (
    <div className="grid gap-3">
      {photo ? (
        <figure className="m-0 overflow-hidden border" style={{ borderColor: "var(--mey-line-strong)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.thumbUrl} alt={photo.title} loading="lazy" className="block aspect-[16/9] w-full object-cover" />
          <figcaption className="truncate px-3 py-1.5 font-mono text-[0.65rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
            WIKIMEDIA COMMONS · {photo.title.toUpperCase()}
          </figcaption>
        </figure>
      ) : photoDown ? (
        <p className="m-0 border px-3 py-2 font-mono text-[0.68rem] tracking-wide" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
          PHOTOS UNAVAILABLE — WIKIMEDIA COMMONS IS OFF THE CHART FOR NOW
        </p>
      ) : (
        <div className="aspect-[16/9] w-full animate-pulse border" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }} aria-hidden="true" />
      )}

      {weather ? (
        <div className="grid gap-2">
          <p className="m-0 flex flex-wrap items-baseline gap-x-3">
            <span className="font-heading text-2xl font-semibold">{Math.round(weather.tempC)}°C</span>
            <span className="text-sm font-semibold" style={{ color: "var(--mey-accent)" }}>
              {weather.label}
            </span>
            <span className="font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
              HUM {Math.round(weather.humidity)}% · WIND {Math.round(weather.windKmh)} KM/H
              {weather.timezone ? ` · ${weather.timezone.toUpperCase()}` : ""}
            </span>
          </p>
          <ul className="m-0 grid list-none grid-cols-2 gap-px border p-0 sm:grid-cols-4" style={{ borderColor: "var(--mey-line)", background: "var(--mey-line)" }}>
            {weather.days.map((d) => (
              <li key={d.date} className="px-2.5 py-2" style={{ background: "var(--mey-surface)" }}>
                <span className="block font-mono text-[0.62rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {formatDay(d.date)}
                </span>
                <span className="block text-sm font-semibold">
                  {Math.round(d.hi)}° / {Math.round(d.lo)}°
                </span>
                <span className="block truncate text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                  {d.label}
                  {d.rainMm > 0 ? ` · ${d.rainMm.toFixed(1)}mm` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="m-0 font-mono text-[0.62rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
            LIVE VIA OPEN-METEO
          </p>
        </div>
      ) : weatherDown ? (
        <p className="m-0 border px-3 py-2 font-mono text-[0.68rem] tracking-wide" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
          WEATHER UNAVAILABLE — OPEN-METEO IS OFF THE CHART FOR NOW
        </p>
      ) : (
        <p className="m-0 font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
          READING THE SKY AT THIS PIN…
        </p>
      )}
    </div>
  );
}
