"use client";

import type { GatewayVariant } from "@/lib/targets";

/**
 * VariantToggle — PROD | DEV segmented control sitting directly above
 * the home mandala. PRESENTATION only: state lives in GatewayMandala
 * (persisted to localStorage there). Lives in page content, never in
 * the axial nav row.
 */
export function VariantToggle({
  value,
  onChange,
}: {
  value: GatewayVariant;
  onChange: (variant: GatewayVariant) => void;
}) {
  const options = [
    { value: "prod" as const, label: "Prod" },
    { value: "dev" as const, label: "Dev" },
  ];
  return (
    <div
      role="group"
      aria-label="MeyGateway variant: production sites or local dev servers"
      className="inline-flex w-fit items-center gap-1 border p-1"
      style={{
        borderColor: "var(--mey-line-strong)",
        background: "var(--mey-surface-muted)",
        borderRadius: "999px",
      }}
    >
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            data-testid={`variant-${o.value}`}
            aria-pressed={active}
            aria-label={`${o.label} variant`}
            onClick={() => onChange(o.value)}
            className="px-4 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.18em] uppercase transition"
            style={
              active
                ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderRadius: "999px" }
                : { color: "var(--mey-text-muted)", borderRadius: "999px" }
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default VariantToggle;
