import type { ReactNode } from "react";
import MeyGlyphFrieze from "./MeyGlyphFrieze";
import "../../styles/tablet.css";

export interface MeyCultTabletProps {
  children: ReactNode;
  className?: string;
}

/**
 * MeyCultTablet — the engraved-stone panel framing ceremonial content
 * (countdown, proclamations). Ported from the abyss obelisk TabletPanel,
 * renamed to the `Mey` law; friezes are mey glyphs.
 */
export default function MeyCultTablet({ children, className = "" }: MeyCultTabletProps) {
  return (
    <div className={`meycult-tablet ${className}`}>
      <MeyGlyphFrieze className="meycult-tablet-frieze" color="#6b5d00" repeat={4} size={14} />
      {children}
      <MeyGlyphFrieze className="meycult-tablet-frieze" color="#6b5d00" repeat={4} size={14} />
    </div>
  );
}
