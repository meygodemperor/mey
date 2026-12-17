import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { FOUNDING_PITCH, SEATS, SITE } from "@/lib/site";
import { getRooms, getSanctuary } from "@/lib/server-data";
import { formatZar } from "@/lib/format";

export const metadata = {
  title: "MeyCitadel — Superhero Sanctuaries",
  description: SITE.description,
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function Home() {
  const [sanctuary, rooms] = await Promise.all([getSanctuary(), getRooms()]);

  return (
    <section className={SECTION}>
      <MeyPageHeader
        align="left"
        kicker="💨 Air seat — Renewal · Superhero Sanctuaries"
        title="Go quiet. Come back able to answer."
        description={
          <p>
            MeyCitadel is the air enterprise of MeyEmpire. Its work is renewal: rooms with no
            signal, a practice that makes the old self loosen its grip, and superhero spiritual
            training as the daily work.
          </p>
        }
      />

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            The founding pitch
          </p>
          <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--mey-text)" }}>
            {FOUNDING_PITCH}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <MeyButton href="/login?next=%2Fdashboard">Enter the sanctuary</MeyButton>
            <MeyButton href="/rooms" variant="outline">See the rooms</MeyButton>
          </div>
        </MeyCard>

        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            First sanctuary
          </p>
          <h2 className="mt-2 mb-2 text-xl font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            {sanctuary ? `${sanctuary.name} — ${sanctuary.city}` : "Cape Town"}
          </h2>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {sanctuary?.blurb ??
              "A stone house under Table Mountain. Check-in 14:00, check-out 11:00."}
          </p>
          <ul className="mt-4 grid gap-2">
            {rooms.slice(0, 3).map((r) => (
              <li key={r.id} className="flex items-baseline justify-between gap-3 text-sm" style={{ color: "var(--mey-text)" }}>
                <span>{r.name}</span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {formatZar(r.nightly_rate_cents)}/night
                </span>
              </li>
            ))}
          </ul>
        </MeyCard>
      </div>

      <MeyCard className="mt-4">
        <h2 className="mt-0 mb-3 text-xl font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          Inside, seven seats
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(SEATS).map(([element, seat]) => (
            <Link
              key={element}
              href={seat.href}
              className="rounded border px-4 py-3 text-sm font-semibold"
              style={{
                background: "var(--mey-surface-muted)",
                borderColor: "var(--mey-line)",
                color: "var(--mey-text)",
              }}
            >
              <span className="block font-mono text-[0.62rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent2)" }}>
                {element} seat
              </span>
              {seat.label}
            </Link>
          ))}
          <Link
            href="/house-menu"
            className="rounded border px-4 py-3 text-sm font-semibold"
            style={{
              background: "var(--mey-surface-muted)",
              borderColor: "var(--mey-line)",
              color: "var(--mey-text)",
            }}
          >
            <span className="block font-mono text-[0.62rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              Members · 18+
            </span>
            House menu
          </Link>
        </div>
        <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Founding round: set up the first sanctuary in Cape Town and run superhero spiritual
          training there daily. Seeding reward for founders: first programme free.
        </p>
      </MeyCard>
    </section>
  );
}
