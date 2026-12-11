"use client";

import { MeyIcon, useMeyMode } from "@meymatrix/ui";

/**
 * ModeSwitcher — cast-iron / blueprint segmented control for the
 * footer. The furnace pack's two modes, picked by moon/sun icons; the
 * active side takes the furnace-orange fill.
 */
export default function ModeSwitcher() {
  const { mode, setMode } = useMeyMode();
  const options = [
    { value: "dark" as const, label: "Cast iron", icon: "moon" as const },
    { value: "light" as const, label: "Blueprint", icon: "sun" as const },
  ];
  return (
    <div
      role="group"
      aria-label="Workshop light: cast-iron dark or blueprint light mode"
      className="inline-flex w-fit items-center gap-1 border p-1"
      style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)", borderRadius: 2 }}
    >
      {options.map((o) => {
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            aria-label={o.value === "dark" ? "Cast iron (dark mode)" : "Blueprint (light mode)"}
            onClick={() => setMode(o.value)}
            className="flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase transition"
            style={
              active
                ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderRadius: 1 }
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
