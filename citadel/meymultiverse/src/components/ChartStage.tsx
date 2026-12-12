/**
 * Revolving chart stage — concentric degree-ticked rings turning slowly
 * behind selector pages. Ring population derives from the user's canon
 * (entries + events plotted); an empty workspace shows the sparse chart.
 * Every ring-encoded fact also exists as a number in the caption.
 */
"use client";

export interface ChartCounts {
  entries: number;
  events: number;
  heroes: number;
  places: number;
}

export default function ChartStage({ counts, plate }: { counts: ChartCounts; plate: string }) {
  const plotted = counts.entries + counts.events;
  const extraRings = Math.max(0, Math.min(6, Math.ceil(plotted / 5)));
  const rings = 2 + extraRings;
  const size = 560;
  const c = size / 2;
  const radii = Array.from({ length: rings }, (_, i) => 70 + i * ((size / 2 - 84) / Math.max(1, rings - 1 || 1)));
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = (i * Math.PI) / 36;
    const long = i % 6 === 0;
    const r1 = radii[radii.length - 1];
    const r2 = r1 + (long ? 16 : 8);
    return { x1: c + Math.cos(a) * r1, y1: c + Math.sin(a) * r1, x2: c + Math.cos(a) * r2, y2: c + Math.sin(a) * r2, long };
  });
  const satellites = Array.from({ length: Math.min(10, plotted) }, (_, i) => {
    const ring = radii[i % radii.length];
    const a = i * 2.399963; // golden angle — deterministic scatter, no Math.random
    return { x: c + Math.cos(a) * ring, y: c + Math.sin(a) * ring, r: 3 + (i % 3) };
  });

  return (
    <figure className="mm-chart" aria-hidden="false">
      <svg viewBox={`0 0 ${size} ${size}`} className="mm-chart-svg" role="img" aria-label={`Chart of ${counts.entries} entries and ${counts.events} events on ${rings} rings`}>
        <g className="mm-chart-spin">
          {radii.map((r, i) => (
            <circle key={i} cx={c} cy={c} r={r} fill="none" stroke="var(--mey-line-strong)" strokeWidth={i % 2 ? 0.7 : 1.2} opacity={0.5 + (i % 3) * 0.18} />
          ))}
          {ticks.map((t, i) => (
            <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="var(--mey-accent)" strokeWidth={t.long ? 1.6 : 0.8} opacity={0.75} />
          ))}
          <line x1={c - radii[radii.length - 1] - 18} y1={c} x2={c + radii[radii.length - 1] + 18} y2={c} stroke="var(--mey-line)" strokeWidth={0.6} />
          <line x1={c} y1={c - radii[radii.length - 1] - 18} x2={c} y2={c + radii[radii.length - 1] + 18} stroke="var(--mey-line)" strokeWidth={0.6} />
        </g>
        <g className="mm-chart-spin-rev">
          {satellites.map((sat, i) => (
            <circle key={i} cx={sat.x} cy={sat.y} r={sat.r} fill="var(--mey-accent2)" opacity={0.9} />
          ))}
        </g>
        <circle cx={c} cy={c} r={5} fill="var(--mey-accent)" />
      </svg>
      <figcaption className="mm-plate-caption">
        <span>{plate}</span>
        <span className="mm-nums">
          {counts.entries} ENTRIES · {counts.events} EVENTS · {counts.heroes} HEROES · {counts.places} PLACES · {rings} RINGS
        </span>
      </figcaption>
    </figure>
  );
}
