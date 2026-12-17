/**
 * Server data for MeyParadise seats. Reads go through the service-role
 * client after the caller's profile + home membership is resolved from
 * the session (RLS stays on for direct client reads; route handlers
 * stamp identity the same way). All device/reading data is
 * user-entered — nothing here pretends to be sensed.
 */
import "server-only";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type {
  AnnouncementView,
  CitadelData,
  CitadelView,
  DeviceView,
  HomeView,
  LedgerEntryView,
  MeterEntryView,
  ProfileView,
  ReadingView,
  RoomView,
  RoutineRunView,
  RoutineView,
  SecurityEventView,
  TaskView,
  WeatherView,
} from "./board-types";
import { deriveLedgerRows, deriveMeterCostCents } from "./derive";

export interface SeatContext {
  userId: string;
  profile: ProfileView;
  home: HomeView;
}

/** Resolve the signed-in user's MeyParadise profile and their home. */
export async function resolveSeat(): Promise<SeatContext | null> {
  const server = await createServerSupabaseClient();
  const { data } = await server.auth.getUser();
  if (!data.user) return null;
  const svc = createServiceSupabaseClient();
  const { data: profile } = await svc
    .from("meyparadise_profiles")
    .select("id, slug, display_name, role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!profile) return null;
  const { data: membership } = await svc
    .from("meyparadise_home_members")
    .select("home_id")
    .eq("profile_id", profile.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!membership) return null;
  const { data: home } = await svc
    .from("meyparadise_homes")
    .select("id, name, city, country, blurb, tariff_cents_per_kwh")
    .eq("id", membership.home_id)
    .maybeSingle();
  if (!home) return null;
  return {
    userId: data.user.id,
    profile: { id: profile.id, slug: profile.slug, displayName: profile.display_name, role: profile.role },
    home: {
      id: home.id,
      name: home.name,
      city: home.city,
      country: home.country,
      blurb: home.blurb,
      tariffCentsPerKwh: home.tariff_cents_per_kwh,
    },
  };
}

/**
 * Open-Meteo weather for the home's city, fail-soft. Probed shape
 * (2026-12-17): GET /v1/forecast?latitude&longitude&current=
 * temperature_2m,relative_humidity_2m&daily=temperature_2m_max,
 * temperature_2m_min,shortwave_radiation_sum&forecast_days=3 —
 * keyless, no timezone param (that variant 400s the whole query).
 * Coordinates resolve from the seeded city table below; an unknown
 * city yields the unavailable state, never invented weather.
 */
const CITY_COORDS: Record<string, { lat: number; lon: number; label: string }> = {
  "cape town": { lat: -33.92, lon: 18.42, label: "Cape Town (Open-Meteo)" },
};

async function fetchWeather(city: string): Promise<WeatherView> {
  const coords = CITY_COORDS[city.trim().toLowerCase()];
  const empty: WeatherView = {
    available: false,
    temperatureC: null,
    humidityPct: null,
    todayMaxC: null,
    todayMinC: null,
    radiationToday: null,
    placeLabel: coords?.label ?? city,
  };
  if (!coords) return empty;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min,shortwave_radiation_sum&forecast_days=3`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) return empty;
    const json = (await res.json()) as {
      current?: { temperature_2m?: number; relative_humidity_2m?: number };
      daily?: {
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        shortwave_radiation_sum?: number[];
      };
    };
    return {
      available: true,
      temperatureC: json.current?.temperature_2m ?? null,
      humidityPct: json.current?.relative_humidity_2m ?? null,
      todayMaxC: json.daily?.temperature_2m_max?.[0] ?? null,
      todayMinC: json.daily?.temperature_2m_min?.[0] ?? null,
      radiationToday: json.daily?.shortwave_radiation_sum?.[0] ?? null,
      placeLabel: coords.label,
    };
  } catch {
    return empty;
  }
}

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0));
const nameOf = (map: Map<string, string>, rawId: unknown, fallback: string) =>
  rawId ? map.get(String(rawId)) ?? fallback : fallback;

export async function getCitadelData(): Promise<CitadelData | null> {
  const seat = await resolveSeat();
  if (!seat) return null;
  const svc = createServiceSupabaseClient();
  const homeId = seat.home.id;
  const homeEq = (table: string) =>
    svc.from(table).select("*").eq("home_id", homeId);

  const [profilesRes, roomsRes, devicesRes, readingsRes, routinesRes, runsRes, tasksRes, meterRes, ledgerRes, securityRes, citadelsRes, linksRes, announcementsRes] =
    await Promise.all([
      svc.from("meyparadise_profiles").select("id, slug, display_name, role"),
      homeEq("meyparadise_rooms").order("sort", { ascending: true }),
      homeEq("meyparadise_devices").order("name", { ascending: true }),
      homeEq("meyparadise_readings").order("recorded_at", { ascending: false }).limit(60),
      homeEq("meyparadise_routines").order("created_at", { ascending: true }),
      homeEq("meyparadise_routine_runs").order("created_at", { ascending: false }).limit(30),
      homeEq("meyparadise_tasks").order("created_at", { ascending: false }),
      homeEq("meyparadise_meter_entries").order("day", { ascending: false }).limit(31),
      homeEq("meyparadise_ledger_entries").order("day", { ascending: false }),
      homeEq("meyparadise_security_events").order("recorded_at", { ascending: false }).limit(40),
      svc.from("meyparadise_citadels").select("*").order("name", { ascending: true }),
      svc.from("meyparadise_link_requests").select("*").eq("from_home_id", homeId),
      svc.from("meyparadise_announcements").select("*").order("created_at", { ascending: false }).limit(20),
    ]);

  const profileById = new Map<string, ProfileView>();
  for (const p of (profilesRes.data ?? []) as Row[]) {
    profileById.set(str(p.id), { id: str(p.id), slug: str(p.slug), displayName: str(p.display_name), role: (p.role === "owner" ? "owner" : "member") as ProfileView["role"] });
  }
  const { data: memberRows } = await svc
    .from("meyparadise_home_members")
    .select("profile_id, role")
    .eq("home_id", homeId);
  const members: ProfileView[] = (memberRows ?? [])
    .map((m: Row) => profileById.get(str(m.profile_id)))
    .filter((p: ProfileView | undefined): p is ProfileView => Boolean(p));

  const roomRows = (roomsRes.data ?? []) as Row[];
  const roomName = new Map(roomRows.map((r) => [str(r.id), str(r.name)]));
  const deviceRows = (devicesRes.data ?? []) as Row[];
  const deviceName = new Map(deviceRows.map((d) => [str(d.id), str(d.name)]));

  const readingRows = (readingsRes.data ?? []) as Row[];
  const readings: ReadingView[] = readingRows.map((r) => {
    const dev = deviceRows.find((d) => str(d.id) === str(r.device_id));
    return {
      id: str(r.id),
      deviceId: str(r.device_id),
      deviceName: deviceName.get(str(r.device_id)) ?? "Unknown device",
      value: num(r.value),
      unit: dev ? str(dev.unit) : "",
      note: str(r.note),
      source: str(r.source) || "user-logged",
      recordedByName: profileById.get(str(r.recorded_by))?.displayName ?? "Household",
      recordedAt: str(r.recorded_at),
    };
  });
  const latestByDevice = new Map<string, ReadingView>();
  for (const r of readings) if (!latestByDevice.has(r.deviceId)) latestByDevice.set(r.deviceId, r);

  const rooms: RoomView[] = roomRows.map((r) => ({
    id: str(r.id),
    name: str(r.name),
    kind: str(r.kind),
    level: str(r.level),
    gridX: num(r.grid_x),
    gridY: num(r.grid_y),
    gridW: num(r.grid_w) || 1,
    gridH: num(r.grid_h) || 1,
    sort: num(r.sort),
    deviceCount: deviceRows.filter((d) => str(d.room_id) === str(r.id)).length,
  }));

  const devices: DeviceView[] = deviceRows.map((d) => {
    const latest = latestByDevice.get(str(d.id));
    return {
      id: str(d.id),
      roomId: d.room_id ? str(d.room_id) : null,
      roomName: nameOf(roomName, d.room_id, "Unassigned"),
      name: str(d.name),
      kind: str(d.kind),
      unit: str(d.unit),
      state: str(d.state),
      stateNote: str(d.state_note),
      updatedAt: str(d.updated_at),
      latestReading: latest ? { value: latest.value, recordedAt: latest.recordedAt, note: latest.note } : null,
    };
  });

  const routineRows = (routinesRes.data ?? []) as Row[];
  const routineName = new Map(routineRows.map((r) => [str(r.id), str(r.name)]));
  const routines: RoutineView[] = routineRows.map((r) => ({
    id: str(r.id),
    name: str(r.name),
    description: str(r.description),
    triggerDeviceId: r.trigger_device_id ? str(r.trigger_device_id) : null,
    triggerDeviceName: nameOf(deviceName, r.trigger_device_id, "—"),
    metric: str(r.metric),
    operator: str(r.operator),
    threshold: num(r.threshold),
    actionText: str(r.action_text),
    enabled: r.enabled === true,
  }));

  const routineRuns: RoutineRunView[] = ((runsRes.data ?? []) as Row[]).map((r) => ({
    id: str(r.id),
    routineName: routineName.get(str(r.routine_id)) ?? "Routine",
    firedValue: r.fired_value == null ? null : num(r.fired_value),
    outcome: str(r.outcome),
    createdAt: str(r.created_at),
  }));

  const tasks: TaskView[] = ((tasksRes.data ?? []) as Row[]).map((t) => ({
    id: str(t.id),
    routineId: t.routine_id ? str(t.routine_id) : null,
    routineName: nameOf(routineName, t.routine_id, ""),
    title: str(t.title),
    detail: str(t.detail),
    status: t.status === "done" ? "done" : "open",
    createdAt: str(t.created_at),
  }));

  const meterEntries: MeterEntryView[] = ((meterRes.data ?? []) as Row[]).map((m) => {
    const kwh = num(m.kwh);
    const tariff = num(m.tariff_cents_per_kwh);
    return {
      id: str(m.id),
      deviceName: nameOf(deviceName, m.device_id, "Main Meter"),
      day: str(m.day),
      kwh,
      tariffCentsPerKwh: tariff,
      costCents: deriveMeterCostCents(kwh, tariff),
      note: str(m.note),
    };
  });

  const ledgerEntries: LedgerEntryView[] = ((ledgerRes.data ?? []) as Row[]).map((l) => ({
    id: str(l.id),
    label: str(l.label),
    amountCents: num(l.amount_cents),
    kind: str(l.kind),
    day: str(l.day),
    note: str(l.note),
    createdByName: profileById.get(str(l.created_by))?.displayName ?? "Household",
  }));

  const { rows: ledgerRows, totalCents: ledgerTotalCents } = deriveLedgerRows(meterEntries, ledgerEntries);

  const securityEvents: SecurityEventView[] = ((securityRes.data ?? []) as Row[]).map((e) => ({
    id: str(e.id),
    deviceName: nameOf(deviceName, e.device_id, "House"),
    kind: str(e.kind),
    state: str(e.state),
    note: str(e.note),
    recordedByName: profileById.get(str(e.recorded_by))?.displayName ?? "Household",
    recordedAt: str(e.recorded_at),
  }));
  const currentLock = securityEvents.find((e) => e.kind === "lock") ?? null;
  const currentArm =
    securityEvents.find((e) => e.kind === "arm" || e.kind === "disarm") ?? null;

  const linkByCitadel = new Map<string, string>();
  for (const l of (linksRes.data ?? []) as Row[]) linkByCitadel.set(str(l.to_citadel_id), str(l.status));
  const citadels: CitadelView[] = ((citadelsRes.data ?? []) as Row[]).map((c) => ({
    id: str(c.id),
    name: str(c.name),
    city: str(c.city),
    country: str(c.country),
    keeperName: str(c.keeper_name),
    blurb: str(c.blurb),
    status: str(c.status),
    myLinkStatus: linkByCitadel.get(str(c.id)) ?? null,
  }));

  const citadelName = new Map(citadels.map((c) => [c.id, c.name]));
  const announcements: AnnouncementView[] = ((announcementsRes.data ?? []) as Row[]).map((a) => ({
    id: str(a.id),
    sourceName: a.citadel_id
      ? nameOf(citadelName, a.citadel_id, "A Superium citadel")
      : a.home_id && str(a.home_id) === homeId
        ? seat.home.name
        : "A Superium home",
    title: str(a.title),
    body: str(a.body),
    createdAt: str(a.created_at),
  }));

  return {
    profile: seat.profile,
    home: seat.home,
    members,
    rooms,
    devices,
    readings,
    routines,
    routineRuns,
    tasks,
    meterEntries,
    ledgerEntries,
    ledgerRows,
    ledgerTotalCents,
    meterTotalKwh: meterEntries.reduce((s, m) => s + m.kwh, 0),
    securityEvents,
    currentLock,
    currentArm,
    citadels,
    announcements,
    weather: await fetchWeather(seat.home.city),
  };
}
