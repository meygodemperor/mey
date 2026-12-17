import type { CSSProperties } from "react";
import { cn } from "../cn";
import "./gov.css";

/** One closed decision in the Council archive. */
export interface MeyArchiveEntry {
  id: string;
  /** Matter title as archived. */
  title: string;
  /** Caller-formatted outcome label (e.g. "Passed", "Failed"). */
  outcome?: string;
  /** Caller-formatted close date. */
  dateLabel: string;
  /** Short snapshot hash (rendered with a leading `#` when absent). */
  hashShort?: string;
  /** When set, the title links to the archived decision. */
  href?: string;
}

export interface MeyArchiveTimelineProps {
  entries: MeyArchiveEntry[];
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyArchiveTimeline — hash-chained closed decisions, newest first as
 * supplied. Server-safe presentational; the caller owns ordering, hashing
 * and export.
 */
export function MeyArchiveTimeline({ entries, className, style }: MeyArchiveTimelineProps) {
  if (entries.length === 0) {
    return (
      <div className={cn("mey-gov-archive", className)} style={style} data-mey-archive-timeline>
        <p className="mey-gov-archive__empty">Nothing archived yet.</p>
      </div>
    );
  }
  return (
    <ol className={cn("mey-gov-archive", className)} style={style} data-mey-archive-timeline>
      {entries.map((entry) => (
        <li key={entry.id} className="mey-gov-archive__item">
          <span className="mey-gov-archive__dot" aria-hidden="true" />
          <div className="mey-gov-archive__body">
            <p className="mey-gov-archive__title">
              {entry.href ? <a href={entry.href}>{entry.title}</a> : entry.title}
            </p>
            <p className="mey-gov-archive__meta">
              <span>{entry.dateLabel}</span>
              {entry.outcome ? <span className="mey-gov-chip mey-gov-chip--accent">{entry.outcome}</span> : null}
              {entry.hashShort ? (
                <span className="mey-gov-archive__hash">{entry.hashShort.startsWith("#") ? entry.hashShort : `#${entry.hashShort}`}</span>
              ) : null}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
