"use client";

import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyGlyphFrieze } from "./MeyGlyphFrieze";
import "./surfaces.css";

export interface MeyDividerProps {
  /** Element whose divider to render. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Stroke color of the glyph mark. Defaults to the element accent. */
  color?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyDividerImplProps extends MeyDividerProps {
  element: MeyElement;
}

/**
 * MeyDivider — structural pacing between sections. Gradient hairlines flank an
 * element-voiced mark: the generic fallback runs the element-glyph frieze, and
 * an element may replace the whole mark via `components.MeyDivider` (e.g.
 * `style`'s razor-slash starburst).
 */
export function MeyDivider(props: MeyDividerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyDivider");
  const Impl = resolveMeyComponent<MeyDividerImplProps>(element, "MeyDivider", MeyDividerFallback);
  return <Impl {...props} element={element} />;
}

export function MeyDividerFallback({ element, color, className, style }: MeyDividerImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      className={["meycult-divider", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-divider
      data-element={element}
      role="separator"
      aria-hidden="true"
    >
      <span className="meycult-divider-rule" />
      <span className="meycult-divider-glyph">
        <MeyGlyphFrieze count={5} size={14} color={color ?? theme.accent} random />
      </span>
      <span className="meycult-divider-rule" />
    </div>
  );
}
