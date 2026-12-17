import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import "./works.css";

export interface MeyOpportunityCardProps {
  /** Opportunity title. */
  title: string;
  /** Caller-formatted kind label (e.g. "Help request", "Task", "Concern"). */
  kindLabel: string;
  /** Caller-formatted place label (e.g. "Bellville"). */
  placeLabel?: string;
  /** Caller-formatted status label (e.g. "Open", "Claimed", "Done"). */
  statusLabel: string;
  /** Caller-formatted urgency label (e.g. "Needed this week"). */
  urgencyLabel?: string;
  /** When set, the title links to the opportunity. */
  href?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyOpportunityCard — one Call opportunity: kind/status labels, linked
 * title, place and urgency lines, and caller-authored body (detail, or a
 * MeyRespondControl). Server-safe presentational; status flow lives in
 * the `@meymatrix/works` engine.
 */
export function MeyOpportunityCard({ title, kindLabel, placeLabel, statusLabel, urgencyLabel, href, children, className, style }: MeyOpportunityCardProps) {
  return (
    <article className={cn("mey-works-card", className)} style={style} data-mey-opportunity-card>
      <div className="mey-works-card__labels">
        <span className="mey-works-chip">{kindLabel}</span>
        <span className="mey-works-chip mey-works-chip--accent">{statusLabel}</span>
        {urgencyLabel ? <span className="mey-works-chip">{urgencyLabel}</span> : null}
      </div>
      <h3 className="mey-works-card__title">
        {href ? <a href={href}>{title}</a> : title}
      </h3>
      {placeLabel ? <p className="mey-works-card__place">{placeLabel}</p> : null}
      {children ? <div className="mey-works-card__body">{children}</div> : null}
    </article>
  );
}
