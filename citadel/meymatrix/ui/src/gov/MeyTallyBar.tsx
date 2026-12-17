import type { CSSProperties } from "react";
import { cn } from "../cn";
import "./gov.css";

export interface MeyTallyBarProps {
  /** Cast weight in favour. */
  forW: number;
  /** Cast weight against. */
  againstW: number;
  /** Cast weight abstaining. */
  abstainW: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyTallyBar — the weighted for / against / abstain split for one matter.
 * Server-safe presentational. The bar is one `role="img"` whose label
 * carries the three numbers, so assistive tech reads the tally, not three
 * anonymous segments. Zero total renders an empty track.
 */
export function MeyTallyBar({ forW, againstW, abstainW, className, style }: MeyTallyBarProps) {
  const total = Math.max(0, forW) + Math.max(0, againstW) + Math.max(0, abstainW);
  const pct = (n: number) => (total > 0 ? `${(Math.max(0, n) / total) * 100}%` : "0%");
  return (
    <div className={cn("mey-gov-tally", className)} style={style} data-mey-tally-bar>
      <div
        className="mey-gov-tally__track"
        role="img"
        aria-label={`For ${forW}, against ${againstW}, abstain ${abstainW}`}
      >
        <span className="mey-gov-tally__for" style={{ width: pct(forW) }} aria-hidden="true" />
        <span className="mey-gov-tally__against" style={{ width: pct(againstW) }} aria-hidden="true" />
        <span className="mey-gov-tally__abstain" style={{ width: pct(abstainW) }} aria-hidden="true" />
      </div>
      <div className="mey-gov-tally__legend" aria-hidden="true">
        <span>For {forW}</span>
        <span>Against {againstW}</span>
        <span>Abstain {abstainW}</span>
      </div>
    </div>
  );
}
