import type { ReactNode } from "react";
import "../../styles/tablet.css";

export interface MeyCultTabletProps {
  children: ReactNode;
  className?: string;
}

const FRIEZE =
  "𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉ 𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉";

/**
 * MeyCultTablet — the engraved-stone panel framing ceremonial content
 * (countdown, proclamations). Ported from the abyss obelisk TabletPanel,
 * renamed to the `Mey` law.
 */
export default function MeyCultTablet({ children, className = "" }: MeyCultTabletProps) {
  return (
    <div className={`meycult-tablet ${className}`}>
      <div className="meycult-tablet-frieze" aria-hidden="true">
        {FRIEZE}
      </div>
      {children}
      <div className="meycult-tablet-frieze" aria-hidden="true">
        {FRIEZE}
      </div>
    </div>
  );
}
