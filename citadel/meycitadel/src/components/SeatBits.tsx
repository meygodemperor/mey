import type { BookingStatus } from "@/lib/board-types";

/** Shared presenters (server-safe): status chips and progress bars. */

const STATUS_LABEL: Record<BookingStatus, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  checked_in: "In the house",
  checked_out: "Departed",
  cancelled: "Cancelled",
};

export function BookingStatusChip({ status }: { status: BookingStatus }) {
  const live = status === "checked_in" || status === "confirmed";
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[0.62rem] font-bold tracking-[0.12em] uppercase"
      style={{
        background: live ? "var(--mey-accent)" : "var(--mey-surface-muted)",
        color: live ? "var(--mey-accent-ink)" : "var(--mey-text-muted)",
        border: "1px solid var(--mey-line)",
      }}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full"
        style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line)" }}
        role="img"
        aria-label={`${label}: ${done} of ${total} done (${pct}%)`}
      >
        <div
          style={{ width: `${pct}%`, background: "var(--mey-accent)", transition: "width 240ms ease" }}
        />
      </div>
      <p
        className="mt-1.5 font-mono text-[0.68rem]"
        style={{ color: "var(--mey-text-muted)" }}
      >
        {done} of {total} · {pct}%
      </p>
    </div>
  );
}

export function KindTag({ kind }: { kind: string }) {
  return (
    <span
      className="inline-flex items-center rounded px-2 py-0.5 font-mono text-[0.62rem] font-bold tracking-[0.12em] uppercase"
      style={{
        background: "color-mix(in srgb, var(--mey-accent) 14%, transparent)",
        color: "var(--mey-accent)",
        border: "1px solid color-mix(in srgb, var(--mey-accent) 42%, transparent)",
      }}
    >
      {kind}
    </span>
  );
}
