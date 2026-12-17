import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import SeatTabs from "@/components/SeatTabs";
import { RotaBoard, TasksBoard } from "@/components/OpsPanel";
import { BookingStatusChip } from "@/components/SeatBits";
import { myProfile } from "@/lib/session";
import { getAnnouncements, getBookings, getRota, getSanctuary, getTasks } from "@/lib/server-data";
import { formatDateShort, formatZar } from "@/lib/format";

export const metadata = {
  title: "Today — the house board",
  description: "Arrivals, departures, rota and housekeeping dispatch for the Cape Town sanctuary today.",
  alternates: { canonical: "/today" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function TodayPage() {
  const [me, sanctuary, bookings, rota, tasks, announcements] = await Promise.all([
    myProfile(),
    getSanctuary(),
    getBookings(),
    getRota(),
    getTasks(),
    getAnnouncements(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const arrivals = bookings.filter(
    (b) => b.status === "confirmed" && b.check_in <= today && b.check_out > today,
  );
  const inHouse = bookings.filter((b) => b.status === "checked_in");
  const departures = bookings.filter(
    (b) => b.status === "checked_in" && b.check_out === today,
  );
  const pinned = announcements.filter((a) => a.pinned);

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meycitadel_bookings", "meycitadel_housekeeping_tasks", "meycitadel_rota_shifts"]} />
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="☀ Sun seat — Today"
        title={`Today at ${sanctuary?.name ?? "the sanctuary"}`}
        description={
          <p>
            {formatDateShort(today)} · check-in {sanctuary?.check_in_time ?? "14:00"} · check-out{" "}
            {sanctuary?.check_out_time ?? "11:00"}
            {me?.kind === "keeper" ? " · keeper view: the whole house" : " · your stays and the house boards"}.
          </p>
        }
      />

      {pinned.length > 0 && (
        <div className="mt-8 grid gap-3">
          {pinned.map((a) => (
            <p key={a.id} className="m-0 rounded border px-4 py-3 text-sm" style={{ background: "color-mix(in srgb, var(--mey-accent) 10%, var(--mey-surface))", borderColor: "var(--mey-line)", color: "var(--mey-text)" }}>
              <strong>{a.title}.</strong> {a.body}
            </p>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <MeyCard>
          <h2 className="mt-0 mb-2 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Arriving
          </h2>
          {arrivals.length === 0 && <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>No arrivals due today.</p>}
          {arrivals.map((b) => (
            <p key={b.id} className="m-0 mb-1 text-sm" style={{ color: "var(--mey-text)" }}>
              {b.guest.display_name} — {b.room.name} until {formatDateShort(b.check_out)}
            </p>
          ))}
        </MeyCard>
        <MeyCard>
          <h2 className="mt-0 mb-2 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            In the house
          </h2>
          {inHouse.length === 0 && <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>The house is between guests.</p>}
          {inHouse.map((b) => (
            <p key={b.id} className="m-0 mb-1 flex flex-wrap items-center gap-2 text-sm" style={{ color: "var(--mey-text)" }}>
              {b.guest.display_name} — {b.room.name} <BookingStatusChip status={b.status} />
            </p>
          ))}
        </MeyCard>
        <MeyCard>
          <h2 className="mt-0 mb-2 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Departing
          </h2>
          {departures.length === 0 && <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>Nobody leaves today.</p>}
          {departures.map((b) => (
            <p key={b.id} className="m-0 mb-1 text-sm" style={{ color: "var(--mey-text)" }}>
              {b.guest.display_name} — {b.room.name} · {formatZar(b.total_cents)}
            </p>
          ))}
        </MeyCard>
      </div>

      <div className="mt-10 grid gap-10">
        <RotaBoard rota={rota.filter((r) => r.shift_on >= today).slice(0, 8)} />
        <TasksBoard tasks={tasks} />
      </div>
    </section>
  );
}
