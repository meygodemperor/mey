import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import SeatTabs from "@/components/SeatTabs";
import BookingPanel from "@/components/BookingPanel";
import { myProfile } from "@/lib/session";
import { getBookings, getRooms, getSanctuary } from "@/lib/server-data";
import { formatZar } from "@/lib/format";

export const metadata = {
  title: "Rooms — the sanctuary",
  description: "The Cape Town sanctuary room by room, and room-night bookings that can never double-hold a night.",
  alternates: { canonical: "/rooms" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function RoomsPage() {
  const [me, sanctuary, rooms, bookings] = await Promise.all([
    myProfile(),
    getSanctuary(),
    getRooms(),
    getBookings(),
  ]);

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meycitadel_bookings"]} />
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="🌍 Earth seat — Rooms"
        title={sanctuary ? `${sanctuary.name}, ${sanctuary.city}` : "The sanctuary"}
        description={
          <p>
            {sanctuary?.blurb ?? "The first sanctuary."} Check-in {sanctuary?.check_in_time} ·
            check-out {sanctuary?.check_out_time}. A room-night belongs to exactly one booking —
            the house system refuses overlaps outright.
          </p>
        }
      />

      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <MeyCard key={room.id}>
            <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              {room.kind} · sleeps {room.sleeps}
            </p>
            <h2 className="mt-1 mb-1 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              {room.name}
            </h2>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{room.features}</p>
            <p className="mt-3 mb-0 font-mono text-sm font-bold" style={{ color: "var(--mey-accent)" }}>
              {formatZar(room.nightly_rate_cents)}
              <span className="font-normal" style={{ color: "var(--mey-text-muted)" }}> / night</span>
            </p>
          </MeyCard>
        ))}
      </div>

      <div className="mt-10 max-w-3xl">
        <BookingPanel
          rooms={rooms}
          bookings={bookings}
          isKeeper={me?.kind === "keeper"}
          myProfileId={me?.id ?? ""}
        />
      </div>
    </section>
  );
}
