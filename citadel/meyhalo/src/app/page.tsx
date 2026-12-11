import Link from "next/link";
import { MeyButton, MeyCard, MeyEye, MeyTag } from "@meymatrix/ui";
import { StatusChip } from "@/components/StatusChip";
import { DRILL_SESSIONS, STATIONS, WATCH_LOG } from "@/lib/content";

const ON_WATCH = [
  {
    name: "Maren Okafor",
    station: "North Vennel Light",
    window: "Dawn Watch · until 06:10",
    text: "Lit the lamp at 04:40 and logged a clean flame.",
  },
  {
    name: "Priya Voss",
    station: "Kellan Rocks Beacon",
    window: "Day relief · rowed out 06:05",
    text: "Relieved on the skerry with fresh gauze and the fog-bell tin.",
  },
  {
    name: "Wren Thane",
    station: "Harrowmere Signal Tower",
    window: "Nightly Muster · 21:00",
    text: "Calls the muster in and writes the night book afterwards.",
  },
];

const STATS = [
  { value: "5 / 7", label: "Stations lit tonight (one low)" },
  { value: "14", label: "Crew on the roster" },
  { value: "412", label: "Watches served this season" },
  { value: "66", label: "Relief kits packed & ready" },
];

const SHORT_NAMES: Record<string, string> = {
  "vennel-head": "Vennel",
  gullhaven: "Gullhaven",
  "kellan-rocks": "Kellan",
  "lowlight-point": "Lowlight",
  harrowmere: "Harrowmere",
  "sable-steps": "Sable Steps",
  "anselm-head": "Anselm",
};

/** Three-letter codes for the coast strip on narrow screens. */
const CODE_NAMES: Record<string, string> = {
  "vennel-head": "Ven",
  gullhaven: "Gul",
  "kellan-rocks": "Kel",
  "lowlight-point": "Low",
  harrowmere: "Har",
  "sable-steps": "Sab",
  "anselm-head": "Ans",
};

const TONE_COLOR: Record<string, string> = {
  lit: "var(--mey-accent)",
  relief: "var(--mey-success)",
  weather: "var(--mey-warning)",
  note: "var(--mey-info)",
};

export default function WatchPage() {
  const litCount = STATIONS.filter((s) => s.status === "lit").length;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-14 px-6 pb-20">
      {/* Hero — the halo eye over the coast */}
      <section className="grid justify-items-center gap-6 pt-6 text-center sm:pt-10">
        <div className="halo-aura grid place-items-center rounded-full p-10">
          <MeyEye element="halo" size={112} label="MeyHalo signal lantern eye" />
        </div>
        <p className="font-mono text-xs font-bold tracking-[0.28em] uppercase" style={{ color: "var(--mey-accent)" }}>
          MeyHalo · Sable Coast Signal Watch
        </p>
        <h1 className="font-heading max-w-3xl text-5xl leading-[1.02] font-semibold tracking-tight uppercase sm:text-7xl">
          The lamps are <span className="lantern-gradient">lit.</span>
        </h1>
        <p className="max-w-2xl text-lg" style={{ color: "var(--mey-text-muted)" }}>
          MeyHalo is a coastal signal-watch club of volunteers who staff seven little
          lighthouses and lookouts, keep the signal lamps honest, run their drills in
          every weather, and carry relief down the cliff path when storms land.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <MeyButton size="lg" href="/signals">Join a signal window</MeyButton>
          <MeyButton size="lg" variant="secondary" href="/crew">Meet the crew</MeyButton>
        </div>
        <p className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          {litCount} of 7 stations lit tonight · one burning low · one dark until the relight
        </p>
      </section>

      {/* Coast strip */}
      <section aria-label="The seven stations along the coast">
        <div className="relative mx-2 mt-2">
          <div aria-hidden="true" className="absolute inset-x-0 top-[5px] border-t-2 border-dashed" style={{ borderColor: "var(--mey-line-strong)" }} />
          <ol className="relative grid grid-cols-7">
            {STATIONS.map((s) => (
              <li key={s.id} className="flex flex-col items-center gap-2 text-center">
                <Link
                  href="/stations"
                  aria-label={`${s.name} — ${s.status}`}
                  className="block rounded-full transition hover:scale-125"
                >
                  <span
                    aria-hidden="true"
                    className={`block size-[11px] rounded-full border-2 ${s.status === "lit" ? "halo-lit-dot" : ""}`}
                    style={{
                      background:
                        s.status === "dark"
                          ? "var(--mey-bg)"
                          : s.status === "dim"
                            ? "color-mix(in srgb, var(--mey-accent) 38%, transparent)"
                            : "var(--mey-accent)",
                      borderColor: s.status === "dark" ? "var(--mey-danger)" : "var(--mey-accent)",
                      boxShadow: s.status === "lit" ? "0 0 10px var(--mey-accent)" : undefined,
                    }}
                  />
                </Link>
                <span className="max-w-full truncate px-0.5 font-mono text-[0.6rem] font-bold tracking-[0.08em] uppercase sm:text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
                  <span className="sm:hidden">{CODE_NAMES[s.id]}</span>
                  <span className="hidden sm:inline">{SHORT_NAMES[s.id]}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-3 text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
          North Vennel Light to Anselm Head — seven stations, one dark until the relight.{" "}
          <Link href="/stations" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
            Walk the coast
          </Link>
        </p>
      </section>

      {/* Stats */}
      <section aria-label="Season at a glance" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border sm:grid-cols-4" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-line)" }}>
        {STATS.map((s) => (
          <div key={s.label} className="grid content-start gap-1 p-5" style={{ background: "var(--mey-surface)" }}>
            <p className="font-heading text-3xl font-semibold" style={{ color: "var(--mey-accent)" }}>{s.value}</p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{s.label}</p>
          </div>
        ))}
      </section>

      {/* On watch now + today's log */}
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.15fr]">
        <section aria-label="On watch right now" className="grid gap-4">
          <h2 className="font-heading text-3xl font-semibold tracking-tight uppercase">On watch right now</h2>
          {ON_WATCH.map((p) => (
            <MeyCard key={p.name}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="font-heading text-xl font-semibold">{p.name}</h3>
                <span className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent)" }}>{p.window}</span>
              </div>
              <p className="mt-1 text-sm font-semibold">{p.station}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{p.text}</p>
            </MeyCard>
          ))}
        </section>

        <section aria-label="Today's watch log" className="grid gap-4">
          <h2 className="font-heading text-3xl font-semibold tracking-tight uppercase">Today&apos;s log</h2>
          <MeyCard>
            <ol className="grid">
              {WATCH_LOG.map((e, i) => (
                <li
                  key={`${e.time}-${e.station}`}
                  className="grid grid-cols-[3.5rem_0.75rem_1fr] items-start gap-3 py-3 ${i > 0 ? 'border-t' : ''}"
                  style={i > 0 ? { borderColor: "var(--mey-line)" } : undefined}
                >
                  <span className="font-mono text-sm font-bold" style={{ color: "var(--mey-accent)" }}>{e.time}</span>
                  <span aria-hidden="true" className="mt-1.5 size-2.5 rounded-full" style={{ background: TONE_COLOR[e.tone] }} />
                  <span>
                    <span className="block text-sm font-semibold">{e.station}</span>
                    <span className="mt-0.5 block text-sm" style={{ color: "var(--mey-text-muted)" }}>{e.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </MeyCard>
        </section>
      </div>

      {/* Next drill + relight callouts */}
      <section aria-label="Next on the coast" className="grid gap-4 sm:grid-cols-2">
        <MeyCard>
          <p className="font-mono text-xs font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>Fire · Next drill</p>
          <h3 className="font-heading mt-2 text-2xl font-semibold">{DRILL_SESSIONS[0].name}</h3>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {DRILL_SESSIONS[0].when} · {DRILL_SESSIONS[0].station} · {DRILL_SESSIONS[0].spots} spots left
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <MeyTag>{DRILL_SESSIONS[0].duration}</MeyTag>
            <MeyButton size="sm" href="/drills">See all drills</MeyButton>
          </div>
        </MeyCard>
        <MeyCard>
          <p className="font-mono text-xs font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>Abyss · The relight</p>
          <h3 className="font-heading mt-2 text-2xl font-semibold">Sable Steps goes back on the chart</h3>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            18,420 of 24,000 marks raised. The Council votes Friday; the crew climbs next month.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <span className="inline-flex">
              <StatusChip status="dark" />
            </span>
            <MeyButton size="sm" href="/campaigns">Fund the relight</MeyButton>
          </div>
        </MeyCard>
      </section>
    </div>
  );
}
