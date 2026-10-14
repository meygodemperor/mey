import type { ReactNode } from "react";
import MeyGlyphFrieze from "./MeyGlyphFrieze";
import "../../styles/tablet.css";

export interface MeyGlyphCardProps {
  children: ReactNode;
  /** Cult eye color — tints the border and friezes. */
  color: string;
  /** Mono eyebrow label, e.g. "Bazaar — primary". */
  label?: string;
  className?: string;
}

/**
 * MeyGlyphCard — the shared explainer card. A mini tablet: the landing-card
 * glass base with a mey glyph frieze strip top and bottom, tinted to the
 * section's cult color.
 */
export default function MeyGlyphCard({ children, color, label, className = "" }: MeyGlyphCardProps) {
  return (
    <div
      className={`meycult-glyph-card ${className}`}
      style={{ borderColor: `color-mix(in srgb, ${color} 30%, transparent)` }}
    >
      <MeyGlyphFrieze className="meycult-glyph-card-frieze" color={color} repeat={2} size={12} />
      {label && (
        <p
          className="uppercase tracking-[0.2em]"
          style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color }}
        >
          {label}
        </p>
      )}
      <div className={label ? "mt-1.5" : ""}>{children}</div>
      <MeyGlyphFrieze className="meycult-glyph-card-frieze" color={color} repeat={2} size={12} />
    </div>
  );
}
