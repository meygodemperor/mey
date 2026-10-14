import type { ReactNode } from "react";
import "../../styles/tablet.css";

export interface MeyGlyphCardProps {
  children: ReactNode;
  /** Cult eye color — tints the border and friezes. */
  color: string;
  /** Mono eyebrow label, e.g. "Bazaar — primary". */
  label?: string;
  className?: string;
}

const FRIEZE =
  "𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉ 𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉";

/**
 * MeyGlyphCard — the shared explainer card. A mini tablet: the landing-card
 * glass base with a hieroglyph frieze strip top and bottom, tinted to the
 * section's cult color.
 */
export default function MeyGlyphCard({ children, color, label, className = "" }: MeyGlyphCardProps) {
  return (
    <div
      className={`meycult-glyph-card ${className}`}
      style={{ borderColor: `color-mix(in srgb, ${color} 30%, transparent)` }}
    >
      <div className="meycult-glyph-card-frieze" style={{ color }} aria-hidden="true">
        {FRIEZE}
      </div>
      {label && (
        <p
          className="uppercase tracking-[0.2em]"
          style={{ fontFamily: "var(--font-mono)", fontSize: "10px", color }}
        >
          {label}
        </p>
      )}
      <div className={label ? "mt-1.5" : ""}>{children}</div>
      <div className="meycult-glyph-card-frieze" style={{ color }} aria-hidden="true">
        {FRIEZE}
      </div>
    </div>
  );
}
