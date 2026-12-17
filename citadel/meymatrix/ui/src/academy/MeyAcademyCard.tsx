import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import "./academy.css";

export interface MeyAcademyCardProps {
  /** Guide title. */
  title: string;
  /** One-line guide summary. */
  summary: string;
  /** Reading time in minutes (engine `Guide.minutes`); shown when set. */
  minutes?: number;
  /** When set, the title links to the guide. */
  href?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyAcademyCard — one guide in the library: linked title, summary and
 * reading-time line. Server-safe presentational; any app-side `Guide`
 * (engine shape: title/summary/minutes) maps field-for-field.
 */
export function MeyAcademyCard({ title, summary, minutes, href, children, className, style }: MeyAcademyCardProps) {
  return (
    <article className={cn("mey-academy-card", className)} style={style} data-mey-academy-card>
      <h3 className="mey-academy-card__title">
        {href ? <a href={href}>{title}</a> : title}
      </h3>
      <p className="mey-academy-card__summary">{summary}</p>
      {minutes !== undefined ? (
        <p className="mey-academy-card__meta">{minutes} min read</p>
      ) : null}
      {children ? <div className="mey-academy-card__body">{children}</div> : null}
    </article>
  );
}
