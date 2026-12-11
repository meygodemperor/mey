"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyEye } from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import PlaceSearch from "@/components/PlaceSearch";
import TripCard from "@/components/TripCard";
import { addStop, createTrip, expensesStore, stopsStore, tripsStore } from "@/lib/atlas-db";
import { formatCoords, formatFix } from "@/lib/format";
import type { PlaceResult } from "@/lib/places";
import { SITE } from "@/lib/site";

const eyebrowCls = "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";

export default function HomePage() {
  const router = useRouter();
  const trips = useMeyStoreRows(tripsStore);
  const stops = useMeyStoreRows(stopsStore);
  const expenses = useMeyStoreRows(expensesStore);
  const [picked, setPicked] = useState<PlaceResult | null>(null);
  const [starting, setStarting] = useState(false);

  const sortedTrips = useMemo(() => {
    if (!trips) return null;
    return [...trips].sort((a, b) => (a.starts_on ?? "9999") < (b.starts_on ?? "9999") ? -1 : 1);
  }, [trips]);

  const stats = useMemo(() => {
    if (!trips || !stops) return null;
    const nights = stops.reduce((n, s) => n + s.nights, 0);
    const countries = new Set(stops.map((s) => s.country_code || s.country).filter(Boolean)).size;
    return { trips: trips.length, pins: stops.length, nights, countries };
  }, [trips, stops]);

  async function startFromPlace() {
    if (!picked || starting) return;
    setStarting(true);
    try {
      const tripId = await createTrip({
        title: `${picked.name} expedition`,
        description: `Charted from a fix at ${formatCoords(picked.lat, picked.lng)}.`,
        currency: "USD",
      });
      await addStop({
        tripId,
        name: picked.name,
        lat: picked.lat,
        lng: picked.lng,
        country: picked.country,
        countryCode: picked.countryCode,
      });
      router.push(`/trips/${tripId}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-14 px-6 pb-20">
      {/* Hero — the compass eye over the chart table */}
      <section className="grid justify-items-center gap-6 pt-8 text-center sm:pt-12">
        <div className="atlas-aura grid place-items-center p-8">
          <MeyEye element="compass" size={128} crop label="MeyAtlas compass eye" />
        </div>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          {SITE.name} · Expedition planner
        </p>
        <h1 className="font-heading m-0 max-w-4xl text-5xl leading-[1.02] font-semibold tracking-tight uppercase sm:text-7xl">
          Chart your <span className="chart-gradient">bearing</span>. Log every landfall.
        </h1>
        <p className="m-0 max-w-2xl text-lg" style={{ color: "var(--mey-text-muted)" }}>
          Lay real pins on a timeline, read live weather over each stop, keep the
          budget in one currency, and carry the whole chart offline. Edits stream
          live into any other open session.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <MeyButton size="lg" href="/trips">Open the trip charts</MeyButton>
          <MeyButton size="lg" variant="secondary" href="/explore">Explore countries</MeyButton>
        </div>
        {stats && (
          <p className="m-0 font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            {stats.trips} {stats.trips === 1 ? "chart" : "charts"} · {stats.pins} pins · {stats.nights} nights ruled · {stats.countries} {stats.countries === 1 ? "country" : "countries"}
          </p>
        )}
      </section>

      {/* Place search — take a fix anywhere on Earth */}
      <section className="atlas-graticule border p-5 sm:p-8" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }}>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          Take a fix
        </p>
        <h2 className="font-heading mt-2 mb-4 text-2xl font-semibold">Search any real place</h2>
        <PlaceSearch id="home-place" label="Place" onPick={setPicked} />
        {picked && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
            <p className="m-0 flex-[1_1_18rem] text-sm">
              <strong>{picked.name}</strong>
              <span className="block font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
                {formatFix(picked.lat, picked.lng)} · {picked.country || picked.displayName}
              </span>
            </p>
            <MeyButton onClick={() => void startFromPlace()} disabled={starting}>
              {starting ? "Charting…" : "Start a trip from here"}
            </MeyButton>
          </div>
        )}
      </section>

      {/* Trip charts */}
      <section className="grid gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
              090° · Expeditions
            </p>
            <h2 className="font-heading m-0 mt-1 text-3xl font-semibold">Trip charts</h2>
          </div>
          <MeyButton variant="outline" href="/trips">All trips</MeyButton>
        </div>
        {sortedTrips === null ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="aspect-[16/10] animate-pulse border" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }} aria-hidden="true" />
            ))}
          </div>
        ) : sortedTrips.length === 0 ? (
          <MeyCard>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No charts ruled yet — take a fix above or open Trips to draw the first one.
            </p>
          </MeyCard>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {sortedTrips.slice(0, 4).map((trip) => {
              const tripStops = (stops ?? []).filter((s) => s.trip_id === trip.id).sort((a, b) => a.sort_order - b.sort_order);
              const spent = (expenses ?? []).filter((e) => e.trip_id === trip.id).reduce((n, e) => n + e.amount_cents, 0);
              const first = tripStops[0];
              return (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  stopsCount={tripStops.length}
                  spentCents={spent}
                  firstFix={first ? formatFix(first.lat, first.lng) : undefined}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Instruments */}
      <section className="grid gap-6">
        <div>
          <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
            Instruments aboard
          </p>
          <h2 className="font-heading m-0 mt-1 text-3xl font-semibold">Live sources, soft failures</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Nominatim", "Real places from OpenStreetMap — every pin carries true latitude and longitude."],
            ["Open-Meteo", "Current skies and a four-day outlook read over each stop, in its own timezone."],
            ["Wikimedia Commons", "The wiki photograph of each place, captioned with its file title."],
            ["Frankfurter", "Budget conversions at the day's ECB reference rate, dated on the plate."],
          ].map(([name, body]) => (
            <MeyCard key={name} className="p-5">
              <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>
                {name}
              </p>
              <p className="m-0 mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>{body}</p>
            </MeyCard>
          ))}
        </div>
      </section>
    </div>
  );
}
