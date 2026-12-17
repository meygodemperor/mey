import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import { StatusChip } from "@/components/StatusChip";
import { STATIONS } from "@/lib/content";

export const metadata = { title: "Stations" };

const SHORT: Record<string, string> = {
  "vennel-head": "Vennel",
  gullhaven: "Gullhaven",
  "kellan-rocks": "Kellan",
  "lowlight-point": "Lowlight",
  harrowmere: "Harrowmere",
  "sable-steps": "Sable Steps",
  "anselm-head": "Anselm",
};

/** Three-letter codes for the coast line on narrow screens. */
const CODE: Record<string, string> = {
  "vennel-head": "Ven",
  gullhaven: "Gul",
  "kellan-rocks": "Kel",
  "lowlight-point": "Low",
  harrowmere: "Har",
  "sable-steps": "Sab",
  "anselm-head": "Ans",
};

export default function StationsPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Earth · Stations"
        title="Seven lookouts, one dark."
        description="Little lighthouses and harbour lookouts spaced a mule-track apart along the Sable Coast, chart marks S-7/01 to S-7/17. Five burn tonight, one burns low at Lowlight Point, and the seventh is held dark at Sable Steps until the relight crew climbs."
      />

      {/* The coast line — north to south, chart order */}
      <section aria-label="Station positions along the coast">
        <div className="relative mx-2 h-24">
          <div aria-hidden="true" className="absolute inset-x-0 top-3 border-t-2 border-dashed" style={{ borderColor: "var(--mey-line-strong)" }} />
          {STATIONS.map((s) => (
            <div key={s.id} className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-2" style={{ left: `${s.along}%` }}>
              <span
                aria-hidden="true"
                className={`block size-3.5 rounded-full border-2 ${s.status === "lit" ? "halo-lit-dot" : ""}`}
                style={{
                  background:
                    s.status === "dark"
                      ? "var(--mey-bg)"
                      : s.status === "dim"
                        ? "color-mix(in srgb, var(--mey-accent) 38%, transparent)"
                        : "var(--mey-accent)",
                  borderColor: s.status === "dark" ? "var(--mey-danger)" : "var(--mey-accent)",
                  boxShadow: s.status === "lit" ? "0 0 12px var(--mey-accent)" : undefined,
                }}
              />
              <span className="font-mono text-[0.62rem] font-bold tracking-[0.08em] whitespace-nowrap uppercase sm:text-xs" style={{ color: "var(--mey-text-muted)" }}>
                <span className="sm:hidden">{CODE[s.id]}</span>
                <span className="hidden sm:inline">{SHORT[s.id]}</span>
              </span>
              <span className="font-mono text-[0.58rem] whitespace-nowrap uppercase sm:text-[0.65rem]" style={{ color: s.status === "dark" ? "var(--mey-danger)" : "var(--mey-text-muted)" }}>
                {s.status === "lit" ? "Lit" : s.status === "dim" ? "Low" : "Dark"}
              </span>
            </div>
          ))}
          <span className="absolute -top-1 left-0 hidden font-mono text-[0.62rem] tracking-[0.14em] uppercase sm:block" style={{ color: "var(--mey-text-muted)" }}>North ↓</span>
          <span className="absolute -top-1 right-0 hidden font-mono text-[0.62rem] tracking-[0.14em] uppercase sm:block" style={{ color: "var(--mey-text-muted)" }}>↓ South</span>
        </div>
      </section>

      <section aria-label="Station cards" className="grid gap-4 sm:grid-cols-2">
        {STATIONS.map((s) => (
          <MeyCard key={s.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-heading text-2xl leading-tight font-semibold">{s.name}</h2>
                <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{s.place}</p>
              </div>
              <StatusChip status={s.status} />
            </div>
            <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>{s.note}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Keeper</dt>
              <dd>{s.keeper}</dd>
              <dt className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Lamp</dt>
              <dd>{s.lamp}</dd>
              <dt className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Signal</dt>
              <dd className="font-mono text-[0.82rem]">{s.signal}</dd>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <MeyTag variant="outline">{s.chartRef}</MeyTag>
              {s.status === "dark" && (
                <Link href="/campaigns" className="text-sm underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
                  Fund the relight
                </Link>
              )}
            </div>
          </MeyCard>
        ))}
      </section>

      <MeyCard>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold">Walk the coast with a keeper</h2>
            <p className="mt-1 max-w-xl text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Station open evenings run on the first clear Friday of each month — lamps lit early, log books open,
              kettle on. New hands shadow a keeper for a full season before touching a wick alone.
            </p>
          </div>
          <MeyButton href="/signals">Find a window to join</MeyButton>
        </div>
      </MeyCard>
    </div>
  );
}
