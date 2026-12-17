import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import "./academy.css";

/** One relevant guide in a context card. */
export interface MeyAcademyContextItem {
  title: string;
  href?: string;
}

export interface MeyAcademyContextCardProps {
  /** Context heading (e.g. "Before you vote"). */
  title: string;
  /** Relevant guides for this surface, in display order. */
  items: MeyAcademyContextItem[];
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyAcademyContextCard — the "guidance alongside, in context" rail card:
 * a heading plus links to the guides matched to the surface the reader is
 * on. Server-safe presentational; matching lives in `@meymatrix/academy`.
 */
export function MeyAcademyContextCard({ title, items, children, className, style }: MeyAcademyContextCardProps) {
  return (
    <aside className={cn("mey-academy-context", className)} style={style} data-mey-academy-context-card aria-label={title}>
      <h3 className="mey-academy-context__title">{title}</h3>
      {items.length > 0 ? (
        <ul className="mey-academy-context__list">
          {items.map((item, i) => (
            <li key={`${item.title}-${i}`} className="mey-academy-context__item">
              {item.href ? <a href={item.href}>{item.title}</a> : item.title}
            </li>
          ))}
        </ul>
      ) : null}
      {children ? <div className="mey-academy-context__body">{children}</div> : null}
    </aside>
  );
}
