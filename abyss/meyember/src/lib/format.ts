/**
 * MeyEmber client-safe types + formatting — pure, no Supabase imports,
 * so client boards can import helpers without dragging next/headers
 * into the browser bundle. Server reads live in ./data.
 */

export interface Bay {
  id: string;
  name: string;
  kind: string;
  notes: string;
  sort_order: number;
}

export interface Member {
  id: string;
  name: string;
  trade: string;
  home_bay: string | null;
  skills: string;
  tools_owned: number;
  joined_on: string;
  bio: string;
}

export interface Tool {
  id: string;
  asset_code: string;
  name: string;
  bay_id: string;
  category: string;
  condition: "Bench-ready" | "Worn" | "Needs service";
  status: "available" | "out" | "maintenance";
  borrowed_by: string | null;
  borrowed_at: string | null;
  due_at: string | null;
}

export interface WorkshopClass {
  id: string;
  title: string;
  instructor: string;
  bay_id: string | null;
  level: string;
  starts_at: string;
  duration_hours: number;
  capacity: number;
  price_cents: number;
  description: string;
}

export interface Enrolment {
  id: string;
  class_id: string;
  member_name: string;
}

export interface Booking {
  id: string;
  bay_id: string;
  member_name: string;
  booking_date: string;
  start_hour: number;
  hours: number;
  project: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
}

export interface Proposal {
  id: string;
  title: string;
  body: string;
  proposer: string;
  status: "open" | "passed" | "tabled";
  created_at: string;
}

export interface Vote {
  id: string;
  proposal_id: string;
  voter_name: string;
  stance: "for" | "against";
}

export interface Campaign {
  id: string;
  title: string;
  body: string;
  goal_cents: number;
  deadline: string | null;
}

export interface Contribution {
  id: string;
  campaign_id: string;
  contributor_name: string;
  amount_cents: number;
  note: string;
  created_at: string;
}

/** Today's date in the workshop's timezone (Africa/Johannesburg), YYYY-MM-DD. */
export function workshopToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());
}

const randFmt = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

/** Integer cents → Rand display (R1 234 rendered as R1234 by en-ZA). */
export function formatRand(cents: number): string {
  return randFmt.format(cents / 100);
}

export function formatDay(iso: string): string {
  const d = new Date(`${iso}T12:00:00+02:00`);
  return new Intl.DateTimeFormat("en-ZA", { weekday: "short", day: "numeric", month: "short" }).format(d);
}

export function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatHour(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}
