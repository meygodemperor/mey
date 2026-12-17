/**
 * Board view types — client-safe shapes shared by the server data
 * fetchers and client components. No server imports live here.
 */

export interface ProfileRow {
  id: string;
  user_id: string | null;
  slug: string;
  handle: string;
  display_name: string;
  kind: "guest" | "keeper";
  bio: string;
  home_city: string;
  created_at: string;
}

export interface SanctuaryRow {
  id: string;
  name: string;
  city: string;
  country: string;
  blurb: string;
  check_in_time: string;
  check_out_time: string;
}

export interface RoomRow {
  id: string;
  sanctuary_id: string;
  name: string;
  kind: string;
  sleeps: number;
  nightly_rate_cents: number;
  features: string;
  sort: number;
}

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "cancelled";

export interface BookingRow {
  id: string;
  profile_id: string;
  room_id: string;
  sanctuary_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  status: BookingStatus;
  total_cents: number;
  created_at: string;
}

export interface BookingView extends BookingRow {
  guest: ProfileRow;
  room: RoomRow;
}

export interface ProgrammeRow {
  id: string;
  sanctuary_id: string;
  track: string;
  title: string;
  description: string;
  days: number;
  level: string;
}

export interface ProgrammeItemRow {
  id: string;
  programme_id: string;
  kind: string;
  title: string;
  day_offset: number;
  starts_minutes: number;
  minutes: number;
  sort: number;
}

export interface ProgrammeView extends ProgrammeRow {
  items: ProgrammeItemRow[];
}

export interface EnrolmentRow {
  id: string;
  profile_id: string;
  programme_id: string;
  started_on: string;
  status: "active" | "completed" | "withdrawn";
}

export interface EnrolmentView extends EnrolmentRow {
  programme: ProgrammeView;
  doneItemIds: string[];
  doneCount: number;
  totalCount: number;
}

export interface JournalRow {
  id: string;
  profile_id: string;
  client_id: string;
  title: string;
  body: string;
  mood: string;
  entry_on: string;
  updated_at: string;
}

export interface AnnouncementRow {
  id: string;
  sanctuary_id: string;
  author_id: string | null;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
}

export interface AnnouncementView extends AnnouncementRow {
  author: ProfileRow | null;
}

export interface RotaRow {
  id: string;
  sanctuary_id: string;
  profile_id: string;
  role: "keeper" | "housekeeping" | "cook" | "guide";
  shift_on: string;
  starts_minutes: number;
  ends_minutes: number;
  notes: string;
}

export interface RotaView extends RotaRow {
  person: ProfileRow;
}

export interface TaskRow {
  id: string;
  booking_id: string;
  room_id: string;
  task_on: string;
  kind: "turnover" | "refresh" | "deep";
  status: "queued" | "done";
  assignee_id: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface TaskView extends TaskRow {
  room: RoomRow;
  assignee: ProfileRow | null;
}

export interface LedgerRow {
  id: string;
  kind: "stay" | "programme" | "donation" | "refund" | "adjustment";
  amount_cents: number;
  profile_id: string | null;
  booking_id: string | null;
  programme_id: string | null;
  note: string;
  created_at: string;
}

export interface LedgerView extends LedgerRow {
  person: ProfileRow | null;
}

export interface MembershipRow {
  profile_id: string;
  display_name: string;
  kind: string;
  stays: number;
  nights: number;
  last_stay_end: string | null;
  tier: string;
  renews_on: string;
}
