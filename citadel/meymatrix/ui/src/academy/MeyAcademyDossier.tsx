import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import "./academy.css";

export interface MeyAcademyDossierProps {
  /** Dossier heading (usually the matter or opportunity it explains). */
  title: string;
  /** Compiled explainer summary (engine `Dossier`); shown when set. */
  summary?: string;
  /** Caller-formatted "who this affects" line (e.g. "Affects voters in Bellville"). */
  affectedLabel?: string;
  /** Constitution clause numbers this dossier touches (engine `Guide.clauseRefs`). */
  clauseRefs?: number[];
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyAcademyDossier — the compiled explainer rail for one matter or
 * opportunity: summary, who-is-affected line, clause chips, and caller
 * body (usually the matched guide cards). Server-safe presentational.
 */
export function MeyAcademyDossier({ title, summary, affectedLabel, clauseRefs, children, className, style }: MeyAcademyDossierProps) {
  return (
    <section className={cn("mey-academy-dossier", className)} style={style} data-mey-academy-dossier aria-label={title}>
      <h3 className="mey-academy-dossier__title">{title}</h3>
      {summary ? <p className="mey-academy-dossier__summary">{summary}</p> : null}
      {affectedLabel ? <p className="mey-academy-dossier__affected">{affectedLabel}</p> : null}
      {clauseRefs && clauseRefs.length > 0 ? (
        <div className="mey-academy-dossier__clauses">
          {clauseRefs.map((n) => (
            <span key={n} className="mey-academy-chip">Clause {n}</span>
          ))}
        </div>
      ) : null}
      {children ? <div className="mey-academy-dossier__body">{children}</div> : null}
    </section>
  );
}
