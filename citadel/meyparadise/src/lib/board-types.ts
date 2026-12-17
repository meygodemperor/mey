/**
 * Board view types — client-safe shapes shared by the server data
 * fetchers and client components. No server imports live here.
 * Telemetry in MeyParadise is always user-entered: readings carry
 * `source: "user-logged"` and the UI labels them as such.
 */

export interface ProfileView {
  id: string;
  slug: string;
  displayName: string;
  role: "owner" | "member";
}

export interface HomeView {
  id: string;
  name: string;
  city: string;
  country: string;
  blurb: string;
  tariffCentsPerKwh: number;
}

export interface RoomView {
  id: string;
  name: string;
  kind: string;
  level: string;
  gridX: number;
  gridY: number;
  gridW: number;
  gridH: number;
  sort: number;
  deviceCount: number;
}

export interface DeviceView {
  id: string;
  roomId: string | null;
  roomName: string;
  name: string;
  kind: string;
  unit: string;
  state: string;
  stateNote: string;
  updatedAt: string;
  latestReading: { value: number; recordedAt: string; note: string } | null;
}

export interface ReadingView {
  id: string;
  deviceId: string;
  deviceName: string;
  value: number;
  unit: string;
  note: string;
  source: string;
  recordedByName: string;
  recordedAt: string;
}

export interface RoutineView {
  id: string;
  name: string;
  description: string;
  triggerDeviceId: string | null;
  triggerDeviceName: string;
  metric: string;
  operator: string;
  threshold: number;
  actionText: string;
  enabled: boolean;
}

export interface RoutineRunView {
  id: string;
  routineName: string;
  firedValue: number | null;
  outcome: string;
  createdAt: string;
}

export interface TaskView {
  id: string;
  routineId: string | null;
  routineName: string;
  title: string;
  detail: string;
  status: "open" | "done";
  createdAt: string;
}

export interface MeterEntryView {
  id: string;
  deviceName: string;
  day: string;
  kwh: number;
  tariffCentsPerKwh: number;
  /** Derived at read time: round(kwh × tariff). Never stored. */
  costCents: number;
  note: string;
}

export interface LedgerEntryView {
  id: string;
  label: string;
  amountCents: number;
  kind: string;
  day: string;
  note: string;
  createdByName: string;
}

export interface LedgerRowView {
  id: string;
  label: string;
  detail: string;
  amountCents: number;
  kind: string;
  day: string;
  origin: "meter-derived" | "manual";
}

export interface SecurityEventView {
  id: string;
  deviceName: string;
  kind: string;
  state: string;
  note: string;
  recordedByName: string;
  recordedAt: string;
}

export interface CitadelView {
  id: string;
  name: string;
  city: string;
  country: string;
  keeperName: string;
  blurb: string;
  status: string;
  myLinkStatus: string | null;
}

export interface AnnouncementView {
  id: string;
  sourceName: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface WeatherView {
  available: boolean;
  temperatureC: number | null;
  humidityPct: number | null;
  todayMaxC: number | null;
  todayMinC: number | null;
  radiationToday: number | null;
  placeLabel: string;
}

export interface CitadelData {
  profile: ProfileView;
  home: HomeView;
  members: ProfileView[];
  rooms: RoomView[];
  devices: DeviceView[];
  readings: ReadingView[];
  routines: RoutineView[];
  routineRuns: RoutineRunView[];
  tasks: TaskView[];
  meterEntries: MeterEntryView[];
  ledgerEntries: LedgerEntryView[];
  /** Derived: meter-derived energy rows + manual entries, newest first. */
  ledgerRows: LedgerRowView[];
  ledgerTotalCents: number;
  meterTotalKwh: number;
  securityEvents: SecurityEventView[];
  /** Latest recorded lock / arm states, derived from the event log. */
  currentLock: SecurityEventView | null;
  currentArm: SecurityEventView | null;
  citadels: CitadelView[];
  announcements: AnnouncementView[];
  weather: WeatherView;
}
