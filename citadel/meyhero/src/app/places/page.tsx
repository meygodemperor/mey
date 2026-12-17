import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { getPlaces } from "@/lib/server-data";
import type { DeedView } from "@/lib/types";

export const metadata: Metadata = {
  title: "Places — deeds by city",
  description: "Where the work happens: deed pins and counts by place.",
  alternates: { canonical: "/places" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

/** Night-map pin positions (x%, y%) for founding cities; hashed fallback. */
const PIN_SPOTS: Record<string, readonly [number, number]> = {
  Lagos: [46, 58],
  Yaba: [51, 50],
  Surulere: [40, 66],
  Lekki: [62, 76],
  Ikeja: [32, 36],
  Ajegunle: [26, 72],
  "Victoria Island": [55, 84],
  Ibadan: [14, 28],
};

function pinFor(place: string, index: number): readonly [number, number] {
  const known = PIN_SPOTS[place];
  if (known) return known;
  let h = 0;
  for (let i = 0; i < place.length; i++) h = (h * 31 + place.charCodeAt(i)) >>> 0;
  return [12 + (h % 76), 18 + ((h >> 3) % 52) + index * 2];
}

function Latest({ deed }: { deed: DeedView }) {
  return (
    <li className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
      <span style={{ color: "var(--mey-text)" }}>{deed.title}</span>
      {deed.status === "verified" ? (
        <span className="ml-1 font-mono text-[10px]" style={{ color: "var(--mey-warning)" }}>
          VERIFIED
        </span>
      ) : null}
    </li>
  );
}

export default async function PlacesPage() {
  const places = await getPlaces();
  return (
    <section className={SECTION}>
      <MeyPageHeader
        align="left"
        kicker="🌍 Earth seat"
        title="Places — where deeds land"
        description={
          <p>
            Every pin is a real logged deed in that place. Counts come straight from the deed
            table — a city ranks by work done there, not by posts about it.
          </p>
        }
      />

      <div
        className="relative mt-10 h-[340px] overflow-hidden rounded-2xl"
        style={{
          border: "1px solid var(--mey-line-strong)",
          background:
            "radial-gradient(60% 50% at 50% 18%, rgba(0,102,255,.28), transparent), linear-gradient(180deg,#04102a 0%, #020617 78%)",
        }}
        role="img"
        aria-label={`Map of deed places: ${places.map((p) => p.place).join(", ")}`}
      >
        <svg className="absolute bottom-0 left-0 h-24 w-full" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,160 L0,120 L60,120 L60,90 L110,90 L110,110 L170,110 L170,70 L230,70 L230,100 L300,100 L300,60 L340,60 L340,40 L360,40 L360,60 L400,60 L400,110 L470,110 L470,80 L540,80 L540,120 L620,120 L620,95 L690,95 L690,55 L750,55 L750,105 L820,105 L820,75 L890,75 L890,115 L960,115 L960,65 L1030,65 L1030,100 L1100,100 L1100,85 L1170,85 L1170,120 L1250,120 L1250,90 L1320,90 L1320,110 L1440,110 L1440,160 Z"
            fill="rgba(2,9,23,.9)"
          />
        </svg>
        {places.map((p, i) => {
          const [x, y] = pinFor(p.place, i);
          return (
            <div key={p.place} className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}>
              <span
                className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold whitespace-nowrap"
                style={{ background: "color-mix(in srgb, var(--mey-accent) 28%, transparent)", color: "var(--mey-text)", border: "1px solid var(--mey-line-strong)" }}
              >
                {p.place} · {p.deeds}
              </span>
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full" style={{ background: "var(--mey-warning)", boxShadow: "0 0 10px var(--mey-warning)" }} />
            </div>
          );
        })}
        {places.length === 0 && (
          <p className="absolute inset-0 grid place-items-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No places yet — the first logged deed drops a pin.
          </p>
        )}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {places.map((p) => (
          <MeyCard key={p.place} className="p-5 text-left">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-bold" style={{ color: "var(--mey-text)" }}>
                {p.place}
              </h2>
              <span className="font-mono text-[11px]" style={{ color: "var(--mey-warning)" }}>
                {p.verified}/{p.deeds} verified
              </span>
            </div>
            <ul className="mt-3 flex flex-col gap-1.5">
              {p.latest.map((d) => (
                <Latest key={d.id} deed={d} />
              ))}
            </ul>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}
