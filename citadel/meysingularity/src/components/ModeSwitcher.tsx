"use client";

import { MeyIcon, useMeyMode } from "@meymatrix/ui";

/**
 * ModeSwitcher — aperture dark (housing) / light (bench) segmented
 * control for the footer account bar, never the axial nav row
 * (eyes-only law). Buttons carry data-testid="mode-dark" /
 * "mode-light" so screenshots can flip modes deterministically.
 */
export default function ModeSwitcher() {
  const { mode, setMode } = useMeyMode();
  const options = [
    { value: "dark" as const, label: "Housing", icon: "moon" as const },
    { value: "light" as const, label: "Bench", icon: "sun" as const },
  ];
  return (
    <div
      role="group"
      aria-label="MeySingularity light: dark housing or bench light mode"
      className="inline-flex w-fit items-center gap-1 border p-1"
      style={{
        borderColor: "var(--mey-line-strong)",
        background: "var(--mey-surface-muted)",
        borderRadius: "999px",
      }}
    >
      {options.map((o) => {
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            data-testid={`mode-${o.value}`}
            aria-pressed={active}
            aria-label={`${o.label} (${o.value} mode)`}
            onClick={() => setMode(o.value)}
            className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase transition"
            style={
              active
                ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderRadius: "999px" }
                : { color: "var(--mey-text-muted)", borderRadius: "999px" }
            }
          >
            <MeyIcon name={o.icon} size={14} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
