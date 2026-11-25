"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyGlyphFrieze } from "./MeyGlyphFrieze";
import "./surfaces.css";

export interface MeyTabletProps {
  /** Element whose tablet voice to render. Falls back to MeyProvider. */
  element?: MeyElement;
  children: ReactNode;
  /** Frieze color. Defaults to the element accent. */
  color?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyTabletImplProps extends MeyTabletProps {
  element: MeyElement;
}

/**
 * MeyTablet — the engraved-stone panel framing ceremonial content
 * (countdown, proclamations). Ported from the abyss obelisk TabletPanel,
 * renamed to the `Mey` law; friezes are mey glyphs.
 */
export function MeyTablet(props: MeyTabletProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTablet");
  const Impl = resolveMeyComponent<MeyTabletImplProps>(element, "MeyTablet", MeyTabletFallback);
  return <Impl {...props} element={element} />;
}

function MeyTabletFallback({ element, children, color, className, style }: MeyTabletImplProps) {
  const theme = useMeyElementTheme(element);
  const tone = color ?? theme.accent;
  return (
    <div
      className={["meycult-tablet", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-tablet
      data-element={element}
    >
      <MeyGlyphFrieze className="meycult-tablet-frieze" color={tone} repeat={4} size={14} />
      {children}
      <MeyGlyphFrieze className="meycult-tablet-frieze" color={tone} repeat={4} size={14} />
    </div>
  );
}
