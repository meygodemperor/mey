"use client";

import { MeyIcon, useMeyMode } from "@meymatrix/ui";

/**
 * ModeSwitcher — struggle-night / muster-paper segmented control for
 * the footer. The struggle pack's two modes: canonical dark (the
 * original's darkness) and the paper light register. Every button
 * carries a `mode-<value>` testid for deterministic design review.
 */
export default function ModeSwitcher() {
  const { mode, setMode } = useMeyMode();
  const options = [
    { value: "dark" as const, label: "Struggle Night", icon: "moon" as const },
    { value: "light" as const, label: "Muster Paper", icon: "sun" as const },
  ];
  return (
    <div
      role="group"
      aria-label="Stage light: struggle-night dark or muster-paper light mode"
      className="inline-flex w-fit items-center gap-1 border p-1"
      style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)", borderRadius: 9999 }}
    >
      {options.map((o) => {
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            data-testid={`mode-${o.value}`}
            aria-pressed={active}
            aria-label={o.value === "dark" ? "Struggle Night (dark mode)" : "Muster Paper (light mode)"}
            onClick={() => setMode(o.value)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase transition"
            style={
              active
                ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderRadius: 9999 }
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
