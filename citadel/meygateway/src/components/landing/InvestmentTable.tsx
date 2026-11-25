import type { CSSProperties } from "react";
import { MeyWordmark } from "@meymatrix/ui";
import {
  FUND_EQUITY,
  FUND_ROWS,
  FUND_TOTAL,
  enterpriseAccent,
} from "@/lib/enterprises";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export interface InvestmentTableProps {
  variant?: "landing" | "deck";
}

/** The founding investment table, shared by the site and the deck. */
export function InvestmentTable({ variant = "landing" }: InvestmentTableProps) {
  return (
    <div className="gw-fund-table-wrap" data-variant={variant}>
      <table className="gw-fund-table">
        <caption className="sr-only">
          Founding raises: 12% equity in each of the twelve enterprises.
        </caption>
        <thead>
          <tr>
            <th scope="col">Enterprise</th>
            <th scope="col">Equity</th>
            <th scope="col">Founding raise</th>
          </tr>
        </thead>
        <tbody>
          {FUND_ROWS.map((enterprise) => (
            <tr
              key={enterprise.element}
              style={
                {
                  "--accent": enterpriseAccent(enterprise),
                } as CSSProperties
              }
            >
              <th scope="row">
                <MeyWordmark
                  element={enterprise.element}
                  name={enterprise.suffix}
                />
              </th>
              <td>{FUND_EQUITY}%</td>
              <td>{USD.format(enterprise.raise)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{FUND_EQUITY}% each</td>
            <td>{USD.format(FUND_TOTAL)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default InvestmentTable;
