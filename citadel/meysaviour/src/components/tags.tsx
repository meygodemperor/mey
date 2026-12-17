import type { Availability, DeploymentStatus, IncidentStatus, OriginKind } from "@/lib/board-types";

const chip =
  "inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[0.66rem] font-bold tracking-[0.12em] uppercase";

function baseStyle(bg: string, fg: string): React.CSSProperties {
  return { background: bg, color: fg, borderColor: "var(--mey-line-strong)", borderRadius: "0.25rem" };
}

export function StatusTag({ status }: { status: IncidentStatus }) {
  const tones: Record<IncidentStatus, [string, string]> = {
    reported: ["var(--mey-warning)", "var(--mey-text-contrast)"],
    triaged: ["var(--mey-info)", "var(--mey-text-contrast)"],
    active: ["var(--mey-accent)", "var(--mey-accent-ink)"],
    contained: ["var(--mey-success)", "var(--mey-text-contrast)"],
    closed: ["var(--mey-surface-muted)", "var(--mey-text-muted)"],
  };
  const [bg, fg] = tones[status];
  return (
    <span className={chip} style={baseStyle(bg, fg)}>
      {status}
    </span>
  );
}

export function AvailabilityTag({ value }: { value: Availability }) {
  const tones: Record<Availability, [string, string]> = {
    available: ["var(--mey-success)", "var(--mey-text-contrast)"],
    deployed: ["var(--mey-accent)", "var(--mey-accent-ink)"],
    standby: ["var(--mey-warning)", "var(--mey-text-contrast)"],
    rest: ["var(--mey-surface-muted)", "var(--mey-text-muted)"],
  };
  const [bg, fg] = tones[value];
  return (
    <span className={chip} style={baseStyle(bg, fg)}>
      {value}
    </span>
  );
}

export function DeploymentTag({ status }: { status: DeploymentStatus }) {
  const tones: Record<DeploymentStatus, [string, string]> = {
    enroute: ["var(--mey-warning)", "var(--mey-text-contrast)"],
    onsite: ["var(--mey-accent)", "var(--mey-accent-ink)"],
    complete: ["var(--mey-success)", "var(--mey-text-contrast)"],
    cancelled: ["var(--mey-surface-muted)", "var(--mey-text-muted)"],
  };
  const [bg, fg] = tones[status];
  return (
    <span className={chip} style={baseStyle(bg, fg)}>
      {status}
    </span>
  );
}

export function SeverityDots({ level }: { level: number }) {
  return (
    <span aria-label={`severity ${level} of 5`} className="inline-flex items-center gap-1" title={`Severity ${level}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          aria-hidden
          className="inline-block h-2 w-2"
          style={{
            borderRadius: "0.125rem",
            background: n <= level ? "var(--mey-accent)" : "var(--mey-line-strong)",
          }}
        />
      ))}
      <span className="ml-1 font-mono text-[0.66rem] font-bold tracking-widest uppercase opacity-70">sev {level}</span>
    </span>
  );
}

/** Seeded/probe rows must never render identically to live operations. */
export function OriginTag({ origin }: { origin: OriginKind }) {
  if (origin === "live") return null;
  const bg = origin === "probe" ? "var(--mey-warning)" : "var(--mey-surface-muted)";
  const fg = origin === "probe" ? "var(--mey-text-contrast)" : "var(--mey-text-muted)";
  return (
    <span
      className={chip}
      style={baseStyle(bg, fg)}
      title={
        origin === "probe"
          ? "Created by a build verification probe — not a live operation"
          : "Seeded founding-round demo data"
      }
    >
      {origin}
    </span>
  );
}

export function AlertTag({ level }: { level: string }) {
  if (!level) return null;
  const bg = level === "Red" ? "var(--mey-danger)" : level === "Orange" ? "var(--mey-warning)" : "var(--mey-info)";
  return (
    <span className={chip} style={baseStyle(bg, "var(--mey-text-contrast)")}>
      GDACS {level}
    </span>
  );
}
