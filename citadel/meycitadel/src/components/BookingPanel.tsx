"use client";

/**
 * BookingPanel — the room booking form and the signed-in guest's
 * bookings. Submits to POST /api/bookings (RPC: booking + ledger row
 * atomic); an overlap comes back as a 409 in house language from the
 * Postgres exclusion constraint. Keepers get status controls; guests
 * may cancel their own.
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import type { BookingView, RoomRow } from "@/lib/board-types";
import { formatDateShort, formatNumber, formatZar } from "@/lib/format";
import { BookingStatusChip } from "./SeatBits";

async function postJson(path: string, body: Record<string, unknown>): Promise<string | null> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  return res.ok ? null : json.error ?? "request failed";
}

function TransitionButton({
  bookingId,
  status,
  label,
  variant = "secondary",
}: {
  bookingId: string;
  status: string;
  label: string;
  variant?: "default" | "secondary" | "outline";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <MeyButton
        size="sm"
        variant={variant}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const err = await postJson("/api/bookings/transition", { booking_id: bookingId, status });
          setBusy(false);
          if (err) setError(err);
          else router.refresh();
        }}
      >
        {label}
      </MeyButton>
      {error && (
        <span role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </span>
      )}
    </span>
  );
}

export default function BookingPanel({
  rooms,
  bookings,
  isKeeper,
  myProfileId,
}: {
  rooms: RoomRow[];
  bookings: BookingView[];
  isKeeper: boolean;
  myProfileId: string;
}) {
  const router = useRouter();
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? "");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(false);
    const err = await postJson("/api/bookings", {
      room_id: roomId,
      check_in: checkIn,
      check_out: checkOut,
      guests,
    });
    setBusy(false);
    if (err) setError(err);
    else {
      setDone(true);
      router.refresh();
    }
  }

  const room = rooms.find((r) => r.id === roomId);
  const nights =
    checkIn && checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;

  return (
    <div className="grid gap-6">
      <form onSubmit={onSubmit} className="grid gap-4 rounded border p-5" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
        <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          Book a room-night
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-room">Room</MeyLabel>
            <MeySelect id="bk-room" value={roomId} onChange={(e) => setRoomId(e.target.value)} required>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {formatZar(r.nightly_rate_cents)}/night
                </option>
              ))}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-guests">Guests</MeyLabel>
            <MeyInput
              id="bk-guests"
              type="number"
              min={1}
              max={room?.sleeps ?? 4}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-in">Check in</MeyLabel>
            <MeyInput id="bk-in" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-out">Check out</MeyLabel>
            <MeyInput id="bk-out" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
          </div>
        </div>
        {room && nights > 0 && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {formatNumber(nights)} night{nights === 1 ? "" : "s"} in the {room.name} —{" "}
            <strong style={{ color: "var(--mey-text)" }}>{formatZar(nights * room.nightly_rate_cents)}</strong>{" "}
            (written to the house ledger when you book).
          </p>
        )}
        {error && (
          <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-success)" }}>
            Held. The booking and its ledger row landed together — see Rooms below and the Ledger seat.
          </p>
        )}
        <MeyButton type="submit" size="lg" disabled={busy} className="justify-self-start">
          {busy ? "Holding the room…" : "Hold these nights"}
        </MeyButton>
      </form>

      <div className="grid gap-3">
        <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          {isKeeper ? "House bookings" : "Your bookings"}
        </h3>
        {bookings.length === 0 && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No bookings yet. Hold a room above and it appears here.
          </p>
        )}
        {bookings.map((b) => (
          <article
            key={b.id}
            className="grid gap-2 rounded border p-4"
            style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <strong style={{ color: "var(--mey-text)" }}>{b.room.name}</strong>
              <BookingStatusChip status={b.status} />
              <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                {b.guest.display_name} · {formatNumber(b.guests)} guest{b.guests === 1 ? "" : "s"}
              </span>
            </div>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {formatDateShort(b.check_in)} → {formatDateShort(b.check_out)} ·{" "}
              <strong style={{ color: "var(--mey-text)" }}>{formatZar(b.total_cents)}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              {isKeeper && b.status === "confirmed" && (
                <TransitionButton bookingId={b.id} status="checked_in" label="Check in" variant="default" />
              )}
              {isKeeper && b.status === "checked_in" && (
                <TransitionButton bookingId={b.id} status="checked_out" label="Check out" variant="default" />
              )}
              {(isKeeper || b.guest.id === myProfileId) && b.status !== "cancelled" && b.status !== "checked_out" && (
                <TransitionButton bookingId={b.id} status="cancelled" label="Cancel booking" variant="outline" />
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
