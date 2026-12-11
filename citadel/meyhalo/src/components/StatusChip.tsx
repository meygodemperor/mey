import type { StationStatus } from "@/lib/content";

const META: Record<StationStatus, { label: string; color: string }> = {
  lit: { label: "Lit", color: "var(--mey-accent)" },
  dim: { label: "Burning low", color: "var(--mey-warning)" },
  dark: { label: "Dark — relight pending", color: "var(--mey-danger)" },
};

/** Station status pill: a lamp dot (pulsing only when lit) plus words, so
 * status never rides on colour alone. */
export function StatusChip({ status }: { status: StationStatus }) {
  const meta = META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.68rem] font-bold tracking-[0.1em] uppercase"
      style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)", background: "var(--mey-surface-muted)" }}
    >
      <span
        aria-hidden="true"
        className={`inline-block size-2 rounded-full ${status === "lit" ? "halo-lit-dot" : ""}`}
        style={{ background: meta.color, boxShadow: status === "lit" ? `0 0 8px ${meta.color}` : undefined }}
      />
      {meta.label}
    </span>
  );
}
