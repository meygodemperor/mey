import { svc } from "./session";
import type { BookingRow } from "./board-types";

/**
 * MeyCitadel mutation helpers for route handlers. Booking + ledger and
 * booking-transition + task/refund pairs are ONE Postgres transaction
 * each (RPCs in the migrations) — never two client writes. The room-
 * night exclusion (23P01) is translated into house language here; the
 * database remains the only arbiter of a double-booking.
 */

export class HouseError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function rpcError(error: { code?: string; message: string }): HouseError {
  if (error.code === "23P01") {
    return new HouseError(
      "That room is already held for part of those nights. Two bookings can never hold one room-night — pick other dates or another room.",
      409,
    );
  }
  if (error.code === "22023") return new HouseError(error.message, 400);
  return new HouseError(error.message, 500);
}

export async function bookRoom(args: {
  profileId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}): Promise<BookingRow> {
  const { data, error } = await svc().rpc("meycitadel_book_room", {
    p_profile: args.profileId,
    p_room: args.roomId,
    p_check_in: args.checkIn,
    p_check_out: args.checkOut,
    p_guests: args.guests,
  });
  if (error) throw rpcError(error);
  const row = (Array.isArray(data) ? data[0] : data) as BookingRow | null;
  if (!row) throw new HouseError("the booking was not recorded", 500);
  return row;
}

export async function transitionBooking(args: {
  bookingId: string;
  status: string;
  assigneeId: string | null;
}): Promise<BookingRow> {
  const { data, error } = await svc().rpc("meycitadel_transition_booking", {
    p_booking: args.bookingId,
    p_status: args.status,
    p_assignee: args.assigneeId,
  });
  if (error) throw rpcError(error);
  const row = (Array.isArray(data) ? data[0] : data) as BookingRow | null;
  if (!row) throw new HouseError("the booking was not updated", 500);
  return row;
}

export async function enrolInProgramme(args: {
  profileId: string;
  programmeId: string;
}): Promise<string> {
  const { data, error } = await svc()
    .from("meycitadel_enrolments")
    .upsert(
      { profile_id: args.profileId, programme_id: args.programmeId, status: "active" },
      { onConflict: "profile_id,programme_id" },
    )
    .select("id")
    .maybeSingle();
  if (error) throw new HouseError(error.message, 500);
  return (data as { id: string }).id;
}

/** Idempotent practice check: checked=true inserts, false deletes. */
export async function setPracticeCompletion(args: {
  enrolmentId: string;
  itemId: string;
  doneOn: string;
  checked: boolean;
}): Promise<void> {
  if (args.checked) {
    const { error } = await svc().from("meycitadel_practice_completions").upsert(
      {
        enrolment_id: args.enrolmentId,
        item_id: args.itemId,
        done_on: args.doneOn,
        note: "",
      },
      { onConflict: "enrolment_id,item_id,done_on", ignoreDuplicates: true },
    );
    if (error) throw new HouseError(error.message, 500);
  } else {
    const { error } = await svc()
      .from("meycitadel_practice_completions")
      .delete()
      .eq("enrolment_id", args.enrolmentId)
      .eq("item_id", args.itemId)
      .eq("done_on", args.doneOn);
    if (error) throw new HouseError(error.message, 500);
  }
}

export async function upsertJournalEntry(args: {
  profileId: string;
  clientId: string;
  title: string;
  body: string;
  mood: string;
  entryOn: string;
}): Promise<void> {
  const { error } = await svc().from("meycitadel_journal_entries").upsert(
    {
      profile_id: args.profileId,
      client_id: args.clientId,
      title: args.title.slice(0, 200),
      body: args.body.slice(0, 8000),
      mood: args.mood.slice(0, 40),
      entry_on: args.entryOn,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "profile_id,client_id" },
  );
  if (error) throw new HouseError(error.message, 500);
}

export async function createAnnouncement(args: {
  sanctuaryId: string;
  authorId: string;
  title: string;
  body: string;
  pinned: boolean;
}): Promise<string> {
  const { data, error } = await svc()
    .from("meycitadel_announcements")
    .insert({
      sanctuary_id: args.sanctuaryId,
      author_id: args.authorId,
      title: args.title.slice(0, 200),
      body: args.body.slice(0, 2000),
      pinned: args.pinned,
    })
    .select("id")
    .single();
  if (error || !data) throw new HouseError(error?.message ?? "announcement was not posted", 500);
  return (data as { id: string }).id;
}

export async function setTaskDone(args: { taskId: string; done: boolean }): Promise<void> {
  const { error } = await svc()
    .from("meycitadel_housekeeping_tasks")
    .update({
      status: args.done ? "done" : "queued",
      completed_at: args.done ? new Date().toISOString() : null,
    })
    .eq("id", args.taskId);
  if (error) throw new HouseError(error.message, 500);
}
