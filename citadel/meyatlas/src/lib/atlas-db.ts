/**
 * MeyAtlas data layer — local-first mirrors of the meyatlas_ tables.
 * IndexedDB (via @meymatrix/pwa synced stores) is the truth the UI
 * reads; Supabase converges it. Rows are public-planner rows (anon RLS
 * policies, see supabase/migrations/20261211000002) so the browser
 * client pushes/pulls directly — no login, the chart is shared.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import {
  createMeySyncedStore,
  meyFlushOutbox,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export interface TripRow {
  id: string;
  title: string;
  description: string;
  cover_url: string;
  currency: string;
  budget_cents: number;
  starts_on: string | null;
  ends_on: string | null;
  created_at: string;
  updated_at: string;
}

export interface StopRow {
  id: string;
  trip_id: string;
  name: string;
  notes: string;
  lat: number;
  lng: number;
  country: string;
  country_code: string;
  arrive_on: string | null;
  nights: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ExpenseRow {
  id: string;
  trip_id: string;
  stop_id: string | null;
  label: string;
  category: string;
  amount_cents: number;
  spent_on: string | null;
  note: string;
  created_at: string;
  updated_at: string;
}

export const tripsStore = createMeySyncedStore<TripRow>("trips");
export const stopsStore = createMeySyncedStore<StopRow>("stops");
export const expensesStore = createMeySyncedStore<ExpenseRow>("expenses");

const TABLE_BY_STORE: Record<string, string> = {
  trips: "meyatlas_trips",
  stops: "meyatlas_stops",
  expenses: "meyatlas_expenses",
};

function nowIso(): string {
  return new Date().toISOString();
}

/** Push the outbox to Supabase, then pull every table into the mirrors. */
export async function flushAtlas(client: SupabaseClient): Promise<MeyFlushResult> {
  return meyFlushOutbox({
    stores: ["trips", "stops", "expenses"],
    async pushOp(op) {
      const table = TABLE_BY_STORE[op.store];
      if (!table) return;
      if (op.op === "remove") {
        const { error } = await client.from(table).delete().eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const payload = (op.payload ?? {}) as Record<string, unknown>;
      const { error } = await client.from(table).upsert(payload, { onConflict: "id" });
      if (error) throw error;
    },
    async pullStore(store) {
      const table = TABLE_BY_STORE[store];
      if (!table) return [];
      const { data, error } = await client.from(table).select("*");
      if (error) throw error;
      return (data ?? []) as Array<Record<string, unknown>>;
    },
  });
}

/** Live across sessions: any trips/stops/expenses change pulls fresh rows
 * into the local mirrors (pending local ops still win their rows). */
export function subscribeAtlasLive(client: SupabaseClient, onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const pull = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void flushAtlas(client)
        .then(() => onChange())
        .catch(() => {});
    }, 800);
  };
  const offs = (["meyatlas_trips", "meyatlas_stops", "meyatlas_expenses"] as const).map((table) =>
    subscribeTableChanges(client, { table, onEvent: () => pull() }),
  );
  return () => {
    if (timer) clearTimeout(timer);
    offs.forEach((off) => off());
  };
}

/* ------------------------------------------------------------------ */
/* Writes — local first, converge on flush.                            */
/* ------------------------------------------------------------------ */

export async function createTrip(input: {
  title: string;
  description?: string;
  currency?: string;
  budgetCents?: number;
  startsOn?: string | null;
  endsOn?: string | null;
}): Promise<string> {
  const ts = nowIso();
  const id = crypto.randomUUID();
  await tripsStore.write({
    id,
    title: input.title,
    description: input.description ?? "",
    cover_url: "",
    currency: (input.currency ?? "ZAR").toUpperCase(),
    budget_cents: input.budgetCents ?? 0,
    starts_on: input.startsOn ?? null,
    ends_on: input.endsOn ?? null,
    created_at: ts,
    updated_at: ts,
  });
  return id;
}

export async function updateTrip(id: string, patch: Partial<Omit<TripRow, "id" | "created_at">>): Promise<void> {
  const row = await tripsStore.read(id);
  if (!row) return;
  await tripsStore.write({ ...row, ...patch, updated_at: nowIso() });
}

export async function deleteTrip(id: string): Promise<void> {
  const stops = (await stopsStore.readAll()).filter((s) => s.trip_id === id);
  const expenses = (await expensesStore.readAll()).filter((e) => e.trip_id === id);
  for (const s of stops) await stopsStore.remove(s.id);
  for (const e of expenses) await expensesStore.remove(e.id);
  await tripsStore.remove(id);
}

export async function addStop(input: {
  tripId: string;
  name: string;
  notes?: string;
  lat: number;
  lng: number;
  country?: string;
  countryCode?: string;
  arriveOn?: string | null;
  nights?: number;
}): Promise<void> {
  const ts = nowIso();
  const existing = (await stopsStore.readAll()).filter((s) => s.trip_id === input.tripId);
  await stopsStore.write({
    id: crypto.randomUUID(),
    trip_id: input.tripId,
    name: input.name,
    notes: input.notes ?? "",
    lat: input.lat,
    lng: input.lng,
    country: input.country ?? "",
    country_code: (input.countryCode ?? "").toUpperCase().slice(0, 2),
    arrive_on: input.arriveOn ?? null,
    nights: input.nights ?? 1,
    sort_order: existing.length + 1,
    created_at: ts,
    updated_at: ts,
  });
}

export async function updateStop(id: string, patch: Partial<Omit<StopRow, "id" | "created_at" | "trip_id">>): Promise<void> {
  const row = await stopsStore.read(id);
  if (!row) return;
  await stopsStore.write({ ...row, ...patch, updated_at: nowIso() });
}

export async function deleteStop(id: string): Promise<void> {
  const expenses = (await expensesStore.readAll()).filter((e) => e.stop_id === id);
  for (const e of expenses) await expensesStore.write({ ...e, stop_id: null, updated_at: nowIso() });
  await stopsStore.remove(id);
}

export async function addExpense(input: {
  tripId: string;
  stopId?: string | null;
  label: string;
  category: string;
  amountCents: number;
  spentOn?: string | null;
  note?: string;
}): Promise<void> {
  const ts = nowIso();
  await expensesStore.write({
    id: crypto.randomUUID(),
    trip_id: input.tripId,
    stop_id: input.stopId ?? null,
    label: input.label,
    category: input.category,
    amount_cents: Math.round(input.amountCents),
    spent_on: input.spentOn ?? null,
    note: input.note ?? "",
    created_at: ts,
    updated_at: ts,
  });
}

export async function deleteExpense(id: string): Promise<void> {
  await expensesStore.remove(id);
}

/** Upload a trip cover to the meyatlas-covers bucket; returns its public URL. */
export async function uploadCover(client: SupabaseClient, tripId: string, file: File): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").toLowerCase();
  const path = `${tripId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await client.storage.from("meyatlas-covers").upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  const { data } = client.storage.from("meyatlas-covers").getPublicUrl(path);
  return data.publicUrl;
}
