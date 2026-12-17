import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { MeyTallyBar } from "./MeyTallyBar";
import "./gov.css";

/** Weighted cast split for one matter — mirrors the gov engine tally shape. */
export interface MeyMatterTally {
  forW: number;
  againstW: number;
  abstainW: number;
}

export interface MeyMatterCardProps {
  /** Matter title. */
  title: string;
  /** Caller-formatted matter type label (e.g. "Advisory"). */
  typeLabel?: string;
  /** Caller-formatted scope label (e.g. "National", an Agency name). */
  scopeLabel?: string;
  /** Caller-formatted status label (e.g. "Voting", "Passed"). */
  statusLabel?: string;
  /** Weighted tally, when the matter has cast weight to show. */
  tally?: MeyMatterTally;
  /** When set, the title links to the matter. */
  href?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyMatterCard — one Council matter in a list: type/scope/status labels,
 * linked title, live tally bar, and caller-authored body below.
 * Server-safe presentational; labels arrive pre-formatted so the kit
 * carries no gov-engine vocabulary.
 */
export function MeyMatterCard({ title, typeLabel, scopeLabel, statusLabel, tally, href, children, className, style }: MeyMatterCardProps) {
  return (
    <article className={cn("mey-gov-matter-card", className)} style={style} data-mey-matter-card>
      {typeLabel || scopeLabel || statusLabel ? (
        <div className="mey-gov-matter-card__labels">
          {typeLabel ? <span className="mey-gov-chip">{typeLabel}</span> : null}
          {scopeLabel ? <span className="mey-gov-chip">{scopeLabel}</span> : null}
          {statusLabel ? <span className="mey-gov-chip mey-gov-chip--accent">{statusLabel}</span> : null}
        </div>
      ) : null}
      <h3 className="mey-gov-matter-card__title">
        {href ? <a href={href}>{title}</a> : title}
      </h3>
      {tally ? <MeyTallyBar {...tally} /> : null}
      {children ? <div className="mey-gov-matter-card__body">{children}</div> : null}
    </article>
  );
}
