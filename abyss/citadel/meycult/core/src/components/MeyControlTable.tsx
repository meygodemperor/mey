import type { ReactNode } from "react";

export interface MeyControlColumn {
  label: ReactNode;
  align?: "left" | "right" | "center";
  width?: string;
}

export interface MeyControlTableProps {
  columns: MeyControlColumn[];
  rows: ReactNode[][];
  /** Shown when there are no rows. */
  empty?: string;
  /** Cult accent — tints the frieze and header rule. Defaults to the gold accent. */
  color?: string;
  className?: string;
}

const ALIGN: Record<NonNullable<MeyControlColumn["align"]>, string> = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
};

/**
 * MeyControlTable — the MeyCult console table. A dark stone surface with a
 * gold header band and ruled rows — the shared record view for the control
 * pages (the ledger, trades, the quest board). Framed in a MeyCultTablet by
 * the page when the engraved-stone surround is wanted.
 */
export default function MeyControlTable({
  columns,
  rows,
  empty = "Nothing recorded yet.",
  color = "#FFE600",
  className = "",
}: MeyControlTableProps) {
  return (
    <div
      className={`overflow-hidden rounded-xl border bg-black/30 ${className}`}
      style={{ borderColor: "var(--color-line)" }}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr style={{ borderBottom: `1px solid ${color}40` }}>
              {columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  style={{ width: c.width, fontFamily: "var(--font-mono)" }}
                  className={`px-4 py-2.5 text-[10px] font-normal uppercase tracking-[0.2em] text-text-muted ${
                    ALIGN[c.align ?? "left"]
                  }`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-6 text-center text-xs text-text-muted"
                >
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((row, r) => (
                <tr
                  key={r}
                  className="transition-colors hover:bg-white/[0.03]"
                  style={{ borderTop: r === 0 ? "none" : "1px solid var(--color-line)" }}
                >
                  {row.map((cell, c) => (
                    <td
                      key={c}
                      className={`px-4 py-3 text-xs text-text ${ALIGN[columns[c]?.align ?? "left"]}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
