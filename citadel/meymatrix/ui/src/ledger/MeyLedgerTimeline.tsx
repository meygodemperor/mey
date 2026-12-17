import type { CSSProperties } from "react";
import { cn } from "../cn";
import "./ledger.css";

/** One open-record entry in a ledger timeline. */
export interface MeyLedgerTimelineEntry {
  id: string;
  /** Caller-formatted entry kind label (e.g. "Decision", "Movement"). */
  kindLabel: string;
  /** Entry label / summary line. */
  label: string;
  /** Caller-formatted entry date. */
  dateLabel: string;
  /** Short entry hash (rendered with a leading `#` when absent). */
  hashShort?: string;
  /** When set, the label links to the entry. */
  href?: string;
}

export interface MeyLedgerTimelineProps {
  entries: MeyLedgerTimelineEntry[];
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyLedgerTimeline — an open-record timeline (decisions, movements, acts):
 * kind chip, label, date and short hash per entry, in caller-supplied
 * order. Server-safe presentational; chaining and verification live in
 * the `@meymatrix/ledger` engine, never here.
 */
export function MeyLedgerTimeline({ entries, className, style }: MeyLedgerTimelineProps) {
  if (entries.length === 0) {
    return (
      <div className={cn("mey-ledger-timeline", className)} style={style} data-mey-ledger-timeline>
        <p className="mey-ledger-timeline__empty">No entries yet.</p>
      </div>
    );
  }
  return (
    <ol className={cn("mey-ledger-timeline", className)} style={style} data-mey-ledger-timeline>
      {entries.map((entry) => (
        <li key={entry.id} className="mey-ledger-timeline__item">
          <span className="mey-ledger-timeline__dot" aria-hidden="true" />
          <div className="mey-ledger-timeline__body">
            <p className="mey-ledger-timeline__label">
              {entry.href ? <a href={entry.href}>{entry.label}</a> : entry.label}
            </p>
            <p className="mey-ledger-timeline__meta">
              <span className="mey-ledger-timeline__kind">{entry.kindLabel}</span>
              <span>{entry.dateLabel}</span>
              {entry.hashShort ? (
                <span className="mey-ledger-timeline__hash">{entry.hashShort.startsWith("#") ? entry.hashShort : `#${entry.hashShort}`}</span>
              ) : null}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
