"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyGlyph, MeyInput, MeyLabel, MeySelect, MeyTag } from "@meymatrix/ui";
import { useMeyStoreRow, useMeyStoreRows } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import PlaceSearch from "@/components/PlaceSearch";
import StopLive from "@/components/StopLive";
import {
  addExpense,
  addStop,
  deleteExpense,
  deleteStop,
  deleteTrip,
  expensesStore,
  stopsStore,
  tripsStore,
  updateStop,
  updateTrip,
  uploadCover,
} from "@/lib/atlas-db";
import {
  EXPENSE_CATEGORIES,
  formatCoords,
  formatConverted,
  formatDay,
  formatDayLong,
  formatFix,
  formatKm,
  formatMoney,
  legKm,
} from "@/lib/format";
import { fetchRates, type PlaceResult } from "@/lib/places";

const eyebrowCls = "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";
const FX_TARGETS = ["USD", "EUR", "GBP", "ZAR"];

export default function TripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const trip = useMeyStoreRow(tripsStore, id);
  const allStops = useMeyStoreRows(stopsStore);
  const allExpenses = useMeyStoreRows(expensesStore);

  const stops = useMemo(
    () => (allStops ?? []).filter((s) => s.trip_id === id).sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
    [allStops, id],
  );
  const expenses = useMemo(
    () => (allExpenses ?? []).filter((e) => e.trip_id === id).sort((a, b) => (a.spent_on ?? "") < (b.spent_on ?? "") ? 1 : -1),
    [allExpenses, id],
  );
  const spent = expenses.reduce((n, e) => n + e.amount_cents, 0);
  const totalKm = stops.reduce((n, s, i) => (i === 0 ? n : n + legKm(stops[i - 1], s)), 0);
  const totalNights = stops.reduce((n, s) => n + s.nights, 0);

  if (trip === undefined || allStops === null) {
    return (
      <div className="mx-auto w-full max-w-6xl px-6 py-16 pb-24">
        <div className="aspect-[16/7] animate-pulse border" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }} aria-hidden="true" />
        <p className="mt-4 font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          Unrolling the chart…
        </p>
      </div>
    );
  }
  if (trip === null) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-4 px-6 py-16 pb-24">
        <h1 className="font-heading m-0 text-3xl font-semibold">This chart is not on the sheet</h1>
        <p className="m-0 max-w-xl" style={{ color: "var(--mey-text-muted)" }}>
          No trip with that bearing exists on this device or in the shared project. It may have been struck from the chart.
        </p>
        <div><MeyButton href="/trips">Back to trip charts</MeyButton></div>
      </div>
    );
  }

  const budgetPct = trip.budget_cents > 0 ? Math.min(100, Math.round((spent / trip.budget_cents) * 100)) : 0;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-10 pb-24">
      <nav aria-label="Breadcrumb" className="font-mono text-[0.68rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        <Link href="/trips" className="hover:opacity-100">Trip charts</Link>
        <span aria-hidden="true"> · </span>
        <span aria-current="page">{trip.title}</span>
      </nav>

      {/* Cover + heading plate */}
      <header className="grid gap-5">
        {trip.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={trip.cover_url} alt="" className="block aspect-[16/7] w-full border object-cover" style={{ borderColor: "var(--mey-line-strong)" }} />
        ) : (
          <div className="atlas-graticule grid aspect-[16/7] w-full place-items-center border" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }}>
            <MeyGlyph element="compass" size={72} label="Compass rose" />
          </div>
        )}
        <div className="grid gap-2">
          <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
            {formatFix(stops[0]?.lat ?? 0, stops[0]?.lng ?? 0)} · {stops.length} pins · {totalNights} nights · {formatKm(totalKm)} ruled
          </p>
          <h1 className="font-heading m-0 text-4xl leading-tight font-semibold sm:text-5xl">{trip.title}</h1>
          <p className="m-0 font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            {formatDayLong(trip.starts_on)} → {formatDayLong(trip.ends_on)}
          </p>
          {trip.description && (
            <p className="m-0 max-w-3xl text-base" style={{ color: "var(--mey-text-muted)" }}>{trip.description}</p>
          )}
        </div>
        <CoverControls tripId={trip.id} onDeleted={() => router.push("/trips")} />
      </header>

      {/* Budget plate */}
      <BudgetPlate
        currency={trip.currency}
        budgetCents={trip.budget_cents}
        spentCents={spent}
        budgetPct={budgetPct}
        tripId={trip.id}
        stops={stops.map((s) => ({ id: s.id, name: s.name }))}
        expenses={expenses}
      />

      {/* Timeline */}
      <section className="grid gap-5">
        <div>
          <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>The ruled line</p>
          <h2 className="font-heading m-0 mt-1 text-3xl font-semibold">Stops, in order</h2>
        </div>
        {stops.length === 0 ? (
          <MeyCard className="p-6">
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No pins on this chart yet — take a fix below and the line begins.
            </p>
          </MeyCard>
        ) : (
          <ol className="atlas-spine m-0 grid list-none gap-6 p-0">
            {stops.map((stop, i) => (
              <li key={stop.id} className="relative pl-10 sm:pl-14">
                <span
                  className="atlas-spine-node absolute top-5 left-0 grid h-6 w-6 place-items-center border font-mono text-[0.65rem] font-bold sm:h-8 sm:w-8"
                  style={{ borderColor: "var(--mey-accent)", background: "var(--mey-surface)", color: "var(--mey-accent)", borderRadius: 2 }}
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <MeyCard className="grid gap-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-heading m-0 text-2xl font-semibold">{stop.name}</h3>
                      <p className="m-0 mt-1 font-mono text-[0.68rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                        {formatCoords(stop.lat, stop.lng)} · {formatFix(stop.lat, stop.lng)}
                      </p>
                      <p className="m-0 mt-1 font-mono text-[0.68rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
                        {formatDay(stop.arrive_on)} · {stop.nights} {stop.nights === 1 ? "night" : "nights"}
                        {i > 0 ? ` · ${formatKm(legKm(stops[i - 1], stop))} from ${stops[i - 1].name}` : " · landfall"}
                        {stop.country ? ` · ${stop.country}` : ""}
                      </p>
                    </div>
                    {stop.country_code && (
                      <Link href={`/explore?country=${encodeURIComponent(stop.country_code)}`} className="shrink-0">
                        <MeyTag>{stop.country_code}</MeyTag>
                      </Link>
                    )}
                  </div>
                  <StopLive name={stop.name} lat={stop.lat} lng={stop.lng} />
                  <StopNotes stopId={stop.id} notes={stop.notes} />
                  <div className="flex flex-wrap gap-2">
                    <MeyButton size="sm" variant="outline" onClick={() => void deleteStop(stop.id)}>Strike pin</MeyButton>
                  </div>
                </MeyCard>
              </li>
            ))}
          </ol>
        )}
      </section>

      <AddStop tripId={trip.id} />
    </div>
  );
}

function CoverControls({ tripId, onDeleted }: { tripId: string; onDeleted: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setNote("");
    try {
      const client = getBrowserClient();
      const url = await uploadCover(client, tripId, file);
      await updateTrip(tripId, { cover_url: url });
      setNote("Cover photo charted to the bucket.");
    } catch {
      setNote("Cover upload unavailable right now — the chart keeps its old plate.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Trip cover photo" onChange={(e) => void onFile(e.target.files?.[0])} />
      <MeyButton size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
        {busy ? "Uploading…" : "Chart a cover photo"}
      </MeyButton>
      {!confirmDelete ? (
        <MeyButton size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>Strike this chart</MeyButton>
      ) : (
        <>
          <MeyButton size="sm" variant="destructive" onClick={() => void deleteTrip(tripId).then(onDeleted)}>Confirm strike</MeyButton>
          <MeyButton size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Keep it</MeyButton>
        </>
      )}
      {note && (
        <p role="status" className="m-0 font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>{note}</p>
      )}
    </div>
  );
}

function StopNotes({ stopId, notes }: { stopId: string; notes: string }) {
  const [value, setValue] = useState(notes);
  const [saved, setSaved] = useState(false);
  useEffect(() => setValue(notes), [notes]);
  return (
    <div className="grid gap-2">
      <MeyLabel htmlFor={`notes-${stopId}`}>Stop notes</MeyLabel>
      <textarea
        id={`notes-${stopId}`}
        value={value}
        rows={2}
        onChange={(e) => {
          setValue(e.target.value);
          setSaved(false);
        }}
        className="w-full border px-3 py-2 text-sm"
        style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)", color: "var(--mey-text)", borderRadius: 2 }}
        placeholder="Log the harbour, the road in, the thing not to miss…"
      />
      <div>
        <MeyButton
          size="sm"
          variant="outline"
          disabled={value === notes}
          onClick={() => {
            void updateStop(stopId, { notes: value }).then(() => setSaved(true));
          }}
        >
          {saved ? "Logged ✓" : "Log notes"}
        </MeyButton>
      </div>
    </div>
  );
}

function AddStop({ tripId }: { tripId: string }) {
  const [picked, setPicked] = useState<PlaceResult | null>(null);
  const [arriveOn, setArriveOn] = useState("");
  const [nights, setNights] = useState("1");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) {
      setMessage("Take a fix first — search and pin a place above the form.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await addStop({
        tripId,
        name: picked.name,
        notes,
        lat: picked.lat,
        lng: picked.lng,
        country: picked.country,
        countryCode: picked.countryCode,
        arriveOn: arriveOn || null,
        nights: Math.max(0, Number(nights) || 0),
      });
      setPicked(null);
      setNotes("");
      setArriveOn("");
      setMessage(`Pin ruled: ${picked.name} at ${formatCoords(picked.lat, picked.lng)}.`);
    } catch {
      setMessage("The pin could not be ruled — try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MeyCard className="p-5 sm:p-6">
      <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>Extend the line</p>
      <h2 className="font-heading mt-1 mb-4 text-2xl font-semibold">Rule a new stop</h2>
      <form onSubmit={(e) => void submit(e)} className="grid gap-4">
        <PlaceSearch id="add-stop-place" label="Place (live Nominatim search)" onPick={(p) => { setPicked(p); setMessage(""); }} />
        {picked && (
          <p role="status" className="m-0 border px-3 py-2 text-sm" style={{ borderColor: "var(--mey-line-strong)" }}>
            Pin fix: <strong>{picked.name}</strong>{" "}
            <span className="font-mono text-[0.68rem]" style={{ color: "var(--mey-accent)" }}>{formatFix(picked.lat, picked.lng)}</span>
            {picked.country ? ` · ${picked.country}` : ""}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <MeyLabel htmlFor="stop-arrive">Arrival date (optional)</MeyLabel>
            <MeyInput id="stop-arrive" type="date" value={arriveOn} onChange={(e) => setArriveOn(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="stop-nights">Nights</MeyLabel>
            <MeyInput id="stop-nights" type="number" min={0} value={nights} onChange={(e) => setNights(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="stop-notes">Notes (optional)</MeyLabel>
          <MeyInput id="stop-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What happens at this pin?" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MeyButton type="submit" disabled={busy || !picked}>{busy ? "Ruling…" : "Rule the pin"}</MeyButton>
          {message && <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{message}</p>}
        </div>
      </form>
    </MeyCard>
  );
}

function BudgetPlate({
  currency,
  budgetCents,
  spentCents,
  budgetPct,
  tripId,
  stops,
  expenses,
}: {
  currency: string;
  budgetCents: number;
  spentCents: number;
  budgetPct: number;
  tripId: string;
  stops: Array<{ id: string; name: string }>;
  expenses: Array<{ id: string; label: string; category: string; amount_cents: number; spent_on: string | null; stop_id: string | null; note: string }>;
}) {
  const [target, setTarget] = useState("USD");
  const [fx, setFx] = useState<{ rate: number; date: string } | null>(null);
  const [fxDown, setFxDown] = useState(false);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>("Other");
  const [stopId, setStopId] = useState("");
  const [spentOn, setSpentOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    setFxDown(false);
    if (target === currency) {
      setFx({ rate: 1, date: "" });
      return;
    }
    fetchRates(currency, [target], ctrl.signal)
      .then((r) => {
        const rate = r.rates[target];
        if (typeof rate !== "number") throw new Error("rate missing");
        setFx({ rate, date: r.date });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setFx(null);
          setFxDown(true);
        }
      });
    return () => ctrl.abort();
  }, [currency, target]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const major = Number(amount.replace(/[^0-9.]/g, ""));
    if (!label.trim() || !Number.isFinite(major) || major < 0) {
      setMessage("Log a label and an amount first.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await addExpense({
        tripId,
        stopId: stopId || null,
        label: label.trim(),
        category,
        amountCents: Math.round(major * 100),
        spentOn: spentOn || null,
      });
      setLabel("");
      setAmount("");
      setMessage("Expense logged to the chart.");
    } catch {
      setMessage("The expense could not be logged — try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  const remaining = budgetCents - spentCents;

  return (
    <section className="grid gap-4">
      <MeyCard className="grid gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>Purser's plate</p>
            <h2 className="font-heading m-0 mt-1 text-2xl font-semibold">Budget &amp; expenses</h2>
          </div>
          <div className="flex items-center gap-2">
            <MeyLabel htmlFor="fx-target">Show in</MeyLabel>
            <MeySelect id="fx-target" aria-label="Conversion currency" value={target} onChange={(e) => setTarget(e.target.value)}>
              {FX_TARGETS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </MeySelect>
          </div>
        </div>

        <div>
          <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-lg">
            <strong>{formatMoney(spentCents, currency)}</strong>
            <span style={{ color: "var(--mey-text-muted)" }}>
              spent{budgetCents > 0 ? ` · ${formatMoney(remaining, currency)} of ${formatMoney(budgetCents, currency)} remaining` : " · no budget ruled"}
            </span>
          </p>
          {budgetCents > 0 && (
            <div className="mt-3 h-2.5 w-full border" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }} role="img" aria-label={`${budgetPct}% of budget spent`}>
              <div className="h-full" style={{ width: `${budgetPct}%`, background: spentCents > budgetCents ? "var(--mey-danger)" : "var(--mey-accent)" }} />
            </div>
          )}
          <p className="mt-2 font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
            {fxDown
              ? "RATES UNAVAILABLE — FRANKFURTER IS OFF THE CHART FOR NOW"
              : fx && target !== currency
                ? `AT ${fx.rate.toFixed(4)} ${target}/${currency}${fx.date ? ` · ECB ${fx.date} VIA FRANKFURTER` : ""}`
                : fx
                  ? `BOOKED IN ${currency}`
                  : "TAKING THE RATE…"}
            {fx && target !== currency && !fxDown ? ` · SPENT ${formatConverted(spentCents, fx.rate, target)}${budgetCents > 0 ? ` · BUDGET ${formatConverted(budgetCents, fx.rate, target)}` : ""}` : ""}
          </p>
        </div>

        {expenses.length === 0 ? (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No money logged yet — the purser's book is blank.
          </p>
        ) : (
          <ul className="m-0 grid list-none gap-0 border p-0" style={{ borderColor: "var(--mey-line)" }}>
            {expenses.map((e, i) => {
              const stop = e.stop_id ? stops.find((s) => s.id === e.stop_id) : undefined;
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5" style={{ borderTop: i ? "1px solid var(--mey-line)" : undefined }}>
                  <span className="min-w-0 flex-[1_1_14rem]">
                    <span className="block truncate text-sm font-semibold">{e.label}</span>
                    <span className="block font-mono text-[0.65rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
                      {formatDay(e.spent_on)}{stop ? ` · AT ${stop.name.toUpperCase()}` : ""}{e.note ? ` · ${e.note.toUpperCase()}` : ""}
                    </span>
                  </span>
                  <MeyTag>{e.category}</MeyTag>
                  <span className="font-mono text-sm font-bold">{formatMoney(e.amount_cents, currency)}</span>
                  <MeyButton size="sm" variant="ghost" onClick={() => void deleteExpense(e.id)} aria-label={`Remove expense ${e.label}`}>
                    Strike
                  </MeyButton>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={(e) => void submit(e)} className="grid gap-4 border-t pt-4 sm:grid-cols-2" style={{ borderColor: "var(--mey-line)" }}>
          <div className="grid gap-2 sm:col-span-2">
            <MeyLabel htmlFor="exp-label">Expense</MeyLabel>
            <MeyInput id="exp-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Diesel — Mossel Bay to Knysna" />
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="exp-amount">Amount ({currency})</MeyLabel>
            <MeyInput id="exp-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="exp-category">Category</MeyLabel>
            <MeySelect id="exp-category" aria-label="Expense category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </MeySelect>
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="exp-stop">Stop (optional)</MeyLabel>
            <MeySelect id="exp-stop" aria-label="Expense stop" value={stopId} onChange={(e) => setStopId(e.target.value)}>
              <option value="">Trip-wide</option>
              {stops.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </MeySelect>
          </div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="exp-on">Date (optional)</MeyLabel>
            <MeyInput id="exp-on" type="date" value={spentOn} onChange={(e) => setSpentOn(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <MeyButton type="submit" disabled={busy}>{busy ? "Logging…" : "Log expense"}</MeyButton>
            {message && <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{message}</p>}
          </div>
        </form>
      </MeyCard>
    </section>
  );
}
