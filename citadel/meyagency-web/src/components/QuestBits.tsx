import { formatPct, formatPts } from "@/lib/format";
import type { PoolView, QuestRow } from "@/lib/types";

/** Shared presenters (server-safe): status chips, pool bars, covers. */

export function StatusChip({ status }: { status: QuestRow["status"] }) {
  const label =
    status === "open"
      ? "Open"
      : status === "in_play"
        ? "In play"
        : status === "completed"
          ? "Completed"
          : status === "failed"
            ? "Failed"
            : "Cancelled";
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[0.62rem] font-bold tracking-[0.12em] uppercase"
      style={{
        background:
          status === "completed"
            ? "var(--mey-accent2)"
            : status === "failed"
              ? "var(--mey-danger)"
              : "var(--mey-accent)",
        color: status === "failed" ? "#fff" : "var(--mey-accent-ink)",
      }}
    >
      {label}
    </span>
  );
}

/** Derived market odds: each side's share of the escrowed pool. */
export function PoolBar({ pool }: { pool: PoolView }) {
  if (pool.poolTotal === 0) {
    return (
      <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
        No stakes yet — be the first to call it.
      </p>
    );
  }
  return (
    <div>
      <div
        className="flex h-3 w-full overflow-hidden rounded-full"
        style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line)" }}
        role="img"
        aria-label={`Market pool ${formatPts(pool.poolTotal)}: ${formatPct(pool.completedPct)} completed, ${formatPct(pool.failedPct)} failed`}
      >
        <div
          style={{
            width: `${pool.completedPct ?? 0}%`,
            background: "var(--mey-accent)",
            transition: "width 240ms ease",
          }}
        />
        <div
          style={{
            width: `${pool.failedPct ?? 0}%`,
            background: "var(--mey-danger)",
            transition: "width 240ms ease",
          }}
        />
      </div>
      <div
        className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 font-mono text-[0.68rem]"
        style={{ color: "var(--mey-text-muted)" }}
      >
        <span>
          <strong style={{ color: "var(--mey-accent)" }}>✓ {formatPct(pool.completedPct)}</strong>{" "}
          lands ({formatPts(pool.completedPool)})
        </span>
        <span>
          <strong style={{ color: "var(--mey-danger)" }}>✗ {formatPct(pool.failedPct)}</strong> flops (
          {formatPts(pool.failedPool)})
        </span>
        <span>pool {formatPts(pool.poolTotal)}</span>
      </div>
    </div>
  );
}

export function CoverPlate({
  photo,
  alt,
  className = "aspect-[16/9] w-full object-cover",
}: {
  photo: { url: string; credit: string } | null;
  alt: string;
  className?: string;
}) {
  if (photo) {
    return (
      <figure className="m-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={alt} className={className} loading="lazy" />
        <figcaption
          className="px-1 pt-1 font-mono text-[0.6rem]"
          style={{ color: "var(--mey-text-muted)" }}
        >
          {photo.credit}
        </figcaption>
      </figure>
    );
  }
  return (
    <div
      className={`${className} arcade-gradient grid place-items-center`}
      role="img"
      aria-label={alt}
      style={{
        background:
          "linear-gradient(135deg, var(--mey-surface-muted) 0%, var(--mey-surface) 55%, rgba(255,138,30,0.35) 100%)",
        color: "var(--mey-text)",
      }}
    >
      <span className="font-mono text-[0.65rem] font-bold tracking-[0.2em] uppercase">
        Quest plate
      </span>
    </div>
  );
}
