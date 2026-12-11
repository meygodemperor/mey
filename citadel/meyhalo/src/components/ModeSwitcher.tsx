"use client";

import { MeyIcon, useMeyMode } from "@meymatrix/ui";

/**
 * ModeSwitcher — dawn/nightfall segmented control for the footer. The
 * lantern pack's two modes, picked by sun/moon icons; the active side
 * takes the amber signal fill.
 */
export default function ModeSwitcher() {
  const { mode, setMode } = useMeyMode();
  const options = [
    { value: "dark" as const, label: "Nightfall", icon: "moon" as const },
    { value: "light" as const, label: "Dawn", icon: "sun" as const },
  ];
  return (
    <div
      role="group"
      aria-label="Watch light: nightfall or dawn mode"
      className="inline-flex w-fit items-center gap-1 rounded-full border p-1"
      style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }}
    >
      {options.map((o) => {
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            aria-label={o.value === "dark" ? "Nightfall (dark mode)" : "Dawn (light mode)"}
            onClick={() => setMode(o.value)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase transition"
            style={
              active
                ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)" }
                : { color: "var(--mey-text-muted)" }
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
