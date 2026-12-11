"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import TripCard from "@/components/TripCard";
import { createTrip, expensesStore, stopsStore, tripsStore } from "@/lib/atlas-db";
import { formatFix } from "@/lib/format";

const eyebrowCls = "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";
const CURRENCIES = ["ZAR", "USD", "EUR", "GBP", "KES", "NGN", "INR", "AUD"];

export default function TripsPage() {
  const router = useRouter();
  const trips = useMeyStoreRows(tripsStore);
  const stops = useMeyStoreRows(stopsStore);
  const expenses = useMeyStoreRows(expensesStore);
  const [title, setTitle] = useState("");
  const [currency, setCurrency] = useState("ZAR");
  const [budget, setBudget] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const sorted = useMemo(() => {
    if (!trips) return null;
    return [...trips].sort((a, b) => (a.starts_on ?? "9999") < (b.starts_on ?? "9999") ? -1 : 1);
  }, [trips]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setFormError("Rule a title for the chart first.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      const budgetCents = budget.trim() ? Math.round(Number(budget.replace(/[^0-9.]/g, "")) * 100) : 0;
      const id = await createTrip({
        title: clean,
        currency,
        budgetCents: Number.isFinite(budgetCents) ? budgetCents : 0,
        startsOn: startsOn || null,
      });
      router.push(`/trips/${id}`);
    } catch {
      setFormError("The chart could not be ruled — try again in a moment.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-10 pb-20">
      <header>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          090° · Expeditions
        </p>
        <h1 className="font-heading m-0 mt-1 text-4xl font-semibold sm:text-5xl">Trip charts</h1>
        <p className="m-0 mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Every expedition on one sheet. Open a chart to lay pins, read the skies
          over them, and keep the money honest.
        </p>
      </header>

      <MeyCard className="p-5 sm:p-6">
        <h2 className="font-heading m-0 text-xl font-semibold">Rule a new chart</h2>
        <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2">
            <MeyLabel htmlFor="trip-title">Trip title</MeyLabel>
            <MeyInput id="trip-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Karoo loop — Calvinia to Carnarvon" />
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="trip-currency">Budget currency</MeyLabel>
            <MeySelect id="trip-currency" aria-label="Budget currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </MeySelect>
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="trip-budget">Budget (major units, optional)</MeyLabel>
            <MeyInput id="trip-budget" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="28500" />
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="trip-starts">Departure date (optional)</MeyLabel>
            <MeyInput id="trip-starts" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
          </div>
          <div className="flex items-end">
            <MeyButton type="submit" disabled={busy}>
              {busy ? "Ruling…" : "Rule this chart"}
            </MeyButton>
          </div>
          {formError && (
            <p role="status" className="m-0 text-sm sm:col-span-2" style={{ color: "var(--mey-danger)" }}>
              {formError}
            </p>
          )}
        </form>
      </MeyCard>

      {sorted === null ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-label="Loading trip charts">
          {[0, 1].map((i) => (
            <div key={i} className="aspect-[16/10] animate-pulse border" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }} aria-hidden="true" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <MeyCard className="p-6">
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Blank sheet. Rule the first chart above — the Garden Route seed is gone, so the bearing is yours.
          </p>
        </MeyCard>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {sorted.map((trip) => {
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
    </div>
  );
}
