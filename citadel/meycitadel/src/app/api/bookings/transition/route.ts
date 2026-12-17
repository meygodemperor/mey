import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";
import { transitionBooking, HouseError } from "@/lib/server-mutations";

/**
 * POST /api/bookings/transition — flip a booking's status. Keepers run
 * the house (check in/out mints housekeeping; cancel mints the refund);
 * a guest may only cancel their own booking.
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    booking_id?: string;
    status?: string;
    assignee_id?: string | null;
  };
  const bookingId = body.booking_id ?? "";
  const status = body.status ?? "";
  if (!bookingId || !status) {
    return NextResponse.json({ error: "booking and status are required" }, { status: 400 });
  }
  const { data: booking } = await svc()
    .from("meycitadel_bookings")
    .select("profile_id")
    .eq("id", bookingId)
    .maybeSingle();
  if (!booking) return NextResponse.json({ error: "booking not found" }, { status: 404 });
  const isKeeper = me.profile.kind === "keeper";
  const isOwn = (booking as { profile_id: string }).profile_id === me.profile.id;
  if (!isKeeper && !(isOwn && status === "cancelled")) {
    return NextResponse.json({ error: "only the keeper moves bookings; guests may cancel their own" }, { status: 403 });
  }
  try {
    const updated = await transitionBooking({
      bookingId,
      status,
      assigneeId: body.assignee_id ?? null,
    });
    return NextResponse.json({ booking: updated });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
