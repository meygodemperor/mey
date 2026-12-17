import { NextResponse } from "next/server";
import { sessionProfile } from "@/lib/session";
import { bookRoom, HouseError } from "@/lib/server-mutations";

/**
 * POST /api/bookings — book a room for the signed-in guest. The RPC
 * writes booking + stay ledger row atomically; the room-night
 * exclusion constraint rejects overlaps with a 409 in house language.
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to book a room" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    room_id?: string;
    check_in?: string;
    check_out?: string;
    guests?: number;
  };
  const roomId = body.room_id ?? "";
  const checkIn = body.check_in ?? "";
  const checkOut = body.check_out ?? "";
  if (!roomId || !checkIn || !checkOut) {
    return NextResponse.json({ error: "room, check-in and check-out are required" }, { status: 400 });
  }
  try {
    const booking = await bookRoom({
      profileId: me.profile.id,
      roomId,
      checkIn,
      checkOut,
      guests: Math.max(1, Math.trunc(body.guests ?? 1) || 1),
    });
    return NextResponse.json({ booking });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
