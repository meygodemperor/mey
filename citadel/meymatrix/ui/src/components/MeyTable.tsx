import type { CSSProperties, ReactNode } from "react";
import "./mey-table.css";

/** One column. `key` indexes each row record; `align` defaults to start. */
export interface MeyTableColumn {
  key: string;
  label: ReactNode;
  align?: "start" | "center" | "end";
}

export interface MeyTableProps {
  columns: MeyTableColumn[];
  /** Row records keyed by column key. Extra keys are ignored. */
  rows: Record<string, ReactNode>[];
  /** Accessible table caption (also rendered as a visible heading when `caption` is set). */
  caption?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyTable — a hairline data table (spec sheets, pricing matrices,
 * deployment rosters). Pure presentation: no sorting/pagination state —
 * callers own data and interactions. Server-safe (no hooks). Voices via
 * --mey-table-* slots (bg/ink/line/head-bg/head-ink/row-hover); the shell
 * cell defaults to --mey-bg so packs re-skin it for free.
 */
export function MeyTable({ columns, rows, caption, className, style }: MeyTableProps) {
  return (
    <div className={["mey-table-wrap", className].filter(Boolean).join(" ")} style={style}>
      <table className="mey-table" data-mey-table>
        {caption ? <caption className="mey-table__caption">{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-align={c.align ?? undefined} className="mey-table__head-cell">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="mey-table__row">
              {columns.map((c) => (
                <td key={c.key} data-align={c.align ?? undefined} className="mey-table__cell">
                  {row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
