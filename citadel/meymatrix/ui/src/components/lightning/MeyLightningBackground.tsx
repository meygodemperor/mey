"use client";

import type { CSSProperties } from "react";
import { useMeyCustomizeOptional } from "../../customize/MeyCustomizeProvider";
import type { MeyBackgroundImplProps } from "../../background/MeyBackground";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import { cn } from "../../cn";
import "./lightning.css";

/** Lightning's canonical ambient mix — the MeyPower paper stage. */
export const LIGHTNING_BACKGROUND_EFFECTS = ["grid", "marker", "grain"] as const;

/** Paper stage density reference: `density: 66` keeps the 24px grid. */
const GRID_BASE = 24;
const DENSITY_BASE = 66;

/**
 * MeyLightningBackground — lightning's `MeyBackground` re-build.
 *
 * A squared exercise-book page, a highlighter wash and print grain. Reads the
 * customize engine when one is mounted; otherwise renders the canonical mix
 * standalone (the shell renders this with zero props). `still` in the effect
 * list renders the bare paper page with no layers.
 */
export default function MeyLightningBackground({
  element = "lightning",
  contained,
  className,
  style,
}: MeyBackgroundImplProps) {
  const theme = useMeyCustomizeOptional()?.theme;
  const { mode } = useMeyMode();
  const fx: string[] = theme?.effects ?? [...LIGHTNING_BACKGROUND_EFFECTS];
  const den = theme?.density ?? DENSITY_BASE;
  const op = theme?.opacity ?? 1;
  const grain = theme?.grain ?? true;
  const still = fx.includes("still");

  const gridSize = Math.max(12, Math.round((den / DENSITY_BASE) * GRID_BASE));
  const gridStyle: CSSProperties = {
    backgroundSize: `${gridSize}px ${gridSize}px`,
    opacity: 0.55 * op,
  };

  return (
    <div
      className={cn("mey-stage mey-lightning-stage", className)}
      style={{
        ...themeVarsFor(element, mode),
        ...(contained ? { position: "absolute", height: "100%" } : null),
        ...style,
      }}
      aria-hidden="true"
      data-mey-background
      data-element={element}
      data-mode={mode}
      data-effects={still ? "still" : fx.join(" ")}
    >
      {!still && fx.includes("grid") && <div className="mey-lightning-layer mey-lightning-grid" style={gridStyle} />}
      {!still && fx.includes("marker") && <div className="mey-lightning-layer mey-lightning-marker" />}
      {!still && grain && fx.includes("grain") && <div className="mey-lightning-layer mey-lightning-grain" />}
    </div>
  );
}
