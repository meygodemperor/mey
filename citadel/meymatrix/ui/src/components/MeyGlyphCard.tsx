"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyGlyphFrieze } from "./MeyGlyphFrieze";
import "./surfaces.css";

export interface MeyGlyphCardProps {
  /** Element whose card voice to render. Falls back to MeyProvider. */
  element?: MeyElement;
  children: ReactNode;
  /** Eye color — tints the border, label and friezes. Defaults to the accent. */
  color?: string;
  /** Mono eyebrow label, e.g. "Bazaar — primary". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyGlyphCardImplProps extends MeyGlyphCardProps {
  element: MeyElement;
}

/**
 * MeyGlyphCard — the shared explainer card. A mini tablet: the landing-card
 * glass base with a mey glyph frieze strip top and bottom, tinted to the
 * section's element color.
 */
export function MeyGlyphCard(props: MeyGlyphCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyGlyphCard");
  const Impl = resolveMeyComponent<MeyGlyphCardImplProps>(element, "MeyGlyphCard", MeyGlyphCardFallback);
  return <Impl {...props} element={element} />;
}

function MeyGlyphCardFallback({ element, children, color, label, className, style }: MeyGlyphCardImplProps) {
  const theme = useMeyElementTheme(element);
  const tone = color ?? theme.accent;
  return (
    <div
      className={["meycult-glyph-card", className].filter(Boolean).join(" ")}
      style={{
        ...theme.vars,
        borderColor: `color-mix(in srgb, ${tone} 30%, transparent)`,
        ...style,
      }}
      data-mey-glyph-card
      data-element={element}
    >
      <MeyGlyphFrieze className="meycult-glyph-card-frieze" color={tone} repeat={2} size={12} />
      {label && (
        <p
          className="uppercase tracking-[0.2em]"
          style={{ fontFamily: "var(--font-label, var(--font-mono))", fontSize: "10px", color: tone }}
        >
          {label}
        </p>
      )}
      <div className={label ? "mt-1.5" : ""}>{children}</div>
      <MeyGlyphFrieze className="meycult-glyph-card-frieze" color={tone} repeat={2} size={12} />
    </div>
  );
}
