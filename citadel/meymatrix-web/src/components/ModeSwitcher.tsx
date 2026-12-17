"use client";

import { MeyIcon, useMeyMode } from "@meymatrix/ui";

/**
 * ModeSwitcher — dark/light segmented control for page/footer
 * surfaces (never the axial nav row: eyes only). Every button
 * carries data-testid="mode-<value>" so captures can flip modes
 * deterministically.
 */
export default function ModeSwitcher() {
  const { mode, setMode } = useMeyMode();
  const options = [
    { value: "dark" as const, label: "Dark", icon: "moon" as const },
    { value: "light" as const, label: "Light", icon: "sun" as const },
  ];
  return (
    <div
      role="group"
      aria-label="Display mode: dark observatory or light paper"
      className="inline-flex w-fit items-center gap-1 border p-1"
      style={{
        borderColor: "var(--mey-line-strong)",
        background: "var(--mey-surface-muted)",
        borderRadius: 6,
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
            aria-label={o.value === "dark" ? "Dark mode" : "Light mode"}
            onClick={() => setMode(o.value)}
            className="inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase transition"
            style={
              active
                ? { background: "var(--observatory-accent)", color: "var(--mey-accent-ink)" }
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
