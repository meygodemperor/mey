import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyLedgerColumn {
  /** Column header label. */
  label: ReactNode;
  /** Column width (e.g. "52mm", "1fr"). */
  width?: string;
  /** Extra class for the body cells of this column. */
  cellClassName?: string;
}

export interface MeyLedgerProps {
  /** Enterprise brand — selects the token set / ruled-table skin. */
  brand?: MeyEmblem;
  /** Column definitions (the leading No. column is built in). */
  columns: MeyLedgerColumn[];
  /** Number of ruled rows to render. */
  rowCount: number;
  /** Minimum height per ruled row (e.g. "14mm"). Default "14mm". */
  rowHeight?: string;
  /** 1-indexed number the rows start at. Default 1. */
  startAt?: number;
  /** Rendered inside each body cell: (rowNumber, columnIndex) => content. */
  renderCell?: (rowNumber: number, columnIndex: number) => ReactNode;
  /**
   * Hide the leading "No." column. The base renderer always shows it; brand
   * implementations may honor this (MeyVanguard's defaults to hidden).
   */
  hideNumbers?: boolean;
  /**
   * Wrap the table in the brand's frame. The base renderer is a bare table;
   * brand implementations may honor this (MeyVanguard's defaults to framed).
   */
  frame?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyLedger — the brand-aware ruled-table proxy.
 *
 * A signature-roll / ledger table: numbered rows, generous handwriting height,
 * unbroken across pages. Identity (header band, gridlines, row numbers) comes
 * from the brand's tokens; a brand may replace the implementation via
 * `components.MeyLedger` (re-build).
 */
export function MeyLedger(props: MeyLedgerProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyLedger", MeyLedgerImpl);
  return <Impl {...props} />;
}

function MeyLedgerImpl({
  brand = "meygod",
  columns,
  rowCount,
  rowHeight = "14mm",
  startAt = 1,
  renderCell,
  className,
  style,
}: MeyLedgerProps) {
  const v = getBrand(brand);
  const numbers = Array.from({ length: rowCount }, (_, i) => startAt + i);

  return (
    <table
      data-brand={brand}
      className={cn("mey-ledger", className)}
      style={{ ...v.cssVars, ...style }}
    >
      <colgroup>
        <col className="mey-ledger-col-no" />
        {columns.map((c, i) => (
          <col key={i} style={c.width ? { width: c.width } : undefined} />
        ))}
      </colgroup>
      <thead>
        <tr>
          <th scope="col" className="mey-ledger-no">
            No.
          </th>
          {columns.map((c, i) => (
            <th key={i} scope="col">
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {numbers.map((n) => (
          <tr key={n} style={{ height: rowHeight }}>
            <td className="mey-ledger-no">{n}</td>
            {columns.map((c, i) => (
              <td key={i} className={c.cellClassName}>
                {renderCell?.(n, i)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
