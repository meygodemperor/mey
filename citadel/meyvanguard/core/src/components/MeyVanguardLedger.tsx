"use client";

import { cn, getBrand, type MeyLedgerProps } from "@meygod/core";
import "../../styles/ledger.css";

export interface MeyVanguardLedgerProps extends MeyLedgerProps {
  /**
   * Wrap the table in the rally-poster frame (dark surface + pink hairline).
   * Default `true`. Pass `false` inside the printable deed sheets, which
   * already supply their own `.deed-ledger-wrap`.
   */
  frame?: boolean;
  /**
   * Hide the leading "No." column. Default `false` — the column shows. The
   * printable signature rolls depend on it; data tables usually don't need it.
   */
  hideNumbers?: boolean;
}

/**
 * MeyVanguardLedger — MeyVanguard's MeyLedger re-build.
 *
 * The rally-poster ledger: a dark frame with a hammer-pink top hairline, pink
 * Unbounded headers and row numbers, and white "write-in" cells — the same
 * table the donation and deed-of-foundation sheets use, now owned by the
 * component instead of page CSS. A brand may replace it via
 * `components.MeyLedger`; this IS that override for `vanguard`.
 */
export default function MeyVanguardLedger({
  brand = "vanguard",
  columns,
  rowCount,
  rowHeight = "2.6rem",
  startAt = 1,
  renderCell,
  frame = true,
  hideNumbers = true,
  className,
  style,
}: MeyVanguardLedgerProps) {
  const v = getBrand(brand);
  const numbers = Array.from({ length: rowCount }, (_, i) => startAt + i);

  const table = (
    <table
      data-brand={brand}
      className={cn("mey-ledger", "mey-ledger--vanguard", !frame && className)}
      style={frame ? undefined : { ...v.cssVars, ...style }}
    >
      <colgroup>
        {!hideNumbers && <col className="mey-ledger-col-no" />}
        {columns.map((c, i) => (
          <col key={i} style={c.width ? { width: c.width } : undefined} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {!hideNumbers && (
            <th scope="col" className="mey-ledger-no">
              No.
            </th>
          )}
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
            {!hideNumbers && <td className="mey-ledger-no">{n}</td>}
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

  if (!frame) return table;

  return (
    <div
      data-brand={brand}
      className={cn("mey-ledger-frame", className)}
      style={{ ...v.cssVars, ...style }}
    >
      {table}
    </div>
  );
}
