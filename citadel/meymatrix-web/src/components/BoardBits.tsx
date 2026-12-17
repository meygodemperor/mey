import type { ReactNode } from "react";
import { MeyCard } from "@meymatrix/ui";

/** Page eyebrow: direction word + seat title, one voice everywhere. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p
      className="font-mono text-xs font-bold tracking-[0.22em] uppercase"
      style={{ color: "var(--observatory-accent)" }}
    >
      {children}
    </p>
  );
}

export function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
}) {
  return (
    <MeyCard className="p-4">
      <p className="font-mono text-[0.68rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        {label}
      </p>
      <p className="mx-stat-num mt-2 text-4xl" style={{ color: "var(--mey-text)" }}>
        {value}
      </p>
      {sub && (
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          {sub}
        </p>
      )}
    </MeyCard>
  );
}

/** Six-pip level meter (0 = unrated, shown hollow). */
export function LevelPips({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Level ${level} of 6`}>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <span
          key={n}
          aria-hidden
          className="inline-block h-2.5 w-2.5"
          style={{
            borderRadius: 2,
            border: "1px solid var(--mey-line-strong)",
            background: n <= level ? "var(--observatory-accent)" : "transparent",
          }}
        />
      ))}
    </span>
  );
}

/** Score sparkline from chronological runs (plain bars, honest scale). */
export function Sparkline({ scores, label }: { scores: number[]; label: string }) {
  if (!scores.length) {
    return (
      <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
        no scored runs yet
      </p>
    );
  }
  return (
    <div>
      <div className="mx-spark" role="img" aria-label={label}>
        {scores.map((s, i) => (
          <span key={i} style={{ height: `${Math.max(8, s)}%` }} title={`${s}`} />
        ))}
      </div>
      <p className="mt-1 font-mono text-[0.65rem]" style={{ color: "var(--mey-text-muted)" }}>
        {scores.map((s) => Math.round(s)).join(" · ")}
      </p>
    </div>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
      {children}
    </p>
  );
}
