"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./background.css";

/** Composable ambient layers for the fallback stage (see background.css).
 * "wash" is the stage's own base gradient and needs no layer div. */
export type MeyBackgroundLayer =
  | "aurora"
  | "rays"
  | "confetti"
  | "grid"
  | "contours"
  | "waves"
  | "blooms"
  | "grain"
  | "halftone";

export interface MeyBackgroundProps {
  /** Element brand — selects the ambient implementation. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Extra composite layers stacked inside the stage (fallback only —
   * element overrides may ignore this). Omit for today's single wash. */
  layers?: MeyBackgroundLayer[];
  /** Effect/layer names to exclude from the impl's effects list (e.g.
   * "caption" on the sun stage, or a layer name on the fallback).
   * Omit — every existing consumer renders exactly as before. */
  fxExclude?: string[];
  /** Fill the nearest positioned ancestor instead of the viewport. */
  contained?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface MeyBackgroundImplProps extends MeyBackgroundProps {
  element: MeyElement;
}

/**
 * MeyBackground — the element-aware ambient stage proxy.
 *
 * The fallback paints a neutral token-driven wash; every element voices its
 * own stage via `components.MeyBackground` (e.g. agency's pyramid canvas).
 * Positioned `fixed inset-0` behind shell content, or `contained` to fill the
 * nearest positioned ancestor (previews, cards, heroes).
 */
export function MeyBackground(props: MeyBackgroundProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyBackground");
  const Impl = resolveMeyComponent<MeyBackgroundImplProps>(element, "MeyBackground", MeyBackgroundFallback);
  return <Impl {...props} element={element} />;
}

function MeyBackgroundFallback({ element, contained, layers, fxExclude, className, style, children }: MeyBackgroundImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      className={["mey-stage pointer-events-none z-0 overflow-hidden", className].filter(Boolean).join(" ")}
      style={{
        ...theme.vars,
        ...(contained ? { position: "absolute", height: "100%" } : null),
        background:
          "radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--primary, #737373) 12%, transparent) 0%, transparent 60%), var(--background, #0a0a0a)",
        ...style,
      }}
      data-mey-background
      data-element={element}
      aria-hidden="true"
    >
      {layers?.filter((layer) => !fxExclude?.includes(layer)).map((layer) => (
        <div key={layer} className={`mey-stage__layer mey-stage__layer--${layer}`} data-mey-layer={layer} />
      ))}
      {children}
    </div>
  );
}
