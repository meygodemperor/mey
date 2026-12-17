/**
 * MeyEmber data layer — server-side reads against the shared Supabase
 * project (meyember_ tables, see supabase/migrations/20261211000001).
 * Writes happen in client components through the browser client so the
 * same anon, RLS-bound pipe serves both directions. Every read fails
 * soft to an empty list: a missing env var degrades the page to its
 * empty state instead of taking the whole workshop down.
 */
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

async function read<T>(build: (db: Awaited<ReturnType<typeof createServerSupabaseClient>>) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  try {
    const db = await createServerSupabaseClient();
    const { data, error } = await build(db);
    if (error) throw error;
    return data ?? [];
  } catch (err) {
    console.error("[meyember] read failed", err);
    return [];
  }
}

export const getBays = () =>
  read<Bay>((db) => db.from("meyember_bays").select("*").order("sort_order"));
export const getMembers = () =>
  read<Member>((db) => db.from("meyember_members").select("*").order("name"));
export const getTools = () =>
  read<Tool>((db) => db.from("meyember_tools").select("*").order("asset_code"));
export const getClasses = () =>
  read<WorkshopClass>((db) => db.from("meyember_classes").select("*").order("starts_at"));
export const getEnrolments = () =>
  read<Enrolment>((db) => db.from("meyember_enrolments").select("*").order("created_at"));
export const getBookings = () =>
  read<Booking>((db) => db.from("meyember_bookings").select("*").order("booking_date").order("start_hour"));
export const getAnnouncements = () =>
  read<Announcement>((db) =>
    db.from("meyember_announcements").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }),
  );
export const getProposals = () =>
  read<Proposal>((db) => db.from("meyember_proposals").select("*").order("created_at", { ascending: false }));
export const getVotes = () => read<Vote>((db) => db.from("meyember_votes").select("*"));
export const getCampaigns = () =>
  read<Campaign>((db) => db.from("meyember_campaigns").select("*").order("deadline", { nullsFirst: false }));
export const getContributions = () =>
  read<Contribution>((db) =>
    db.from("meyember_contributions").select("*").order("created_at", { ascending: false }),
  );

// Types + formatters re-exported for server pages (client-safe home:
// src/lib/format.ts — boards import from there directly).
export type {
  Announcement, Bay, Booking, Campaign, Contribution, Enrolment, Member,
  Proposal, Tool, Vote, WorkshopClass,
} from "./format";
export { formatDay, formatHour, formatRand, formatWhen, workshopToday } from "./format";
import type {
  Announcement, Bay, Booking, Campaign, Contribution, Enrolment, Member,
  Proposal, Tool, Vote, WorkshopClass,
} from "./format";
