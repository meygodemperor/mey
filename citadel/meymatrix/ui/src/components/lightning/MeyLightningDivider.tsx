"use client";

import type { CSSProperties } from "react";
import type { MeyDividerImplProps } from "../MeyDivider";
import { useMeyElementTheme } from "../../brand/MeyMode";
import "./lightning.css";

/**
 * MeyLightningDivider — lightning's divider mark: two hairlines around a
 * 45° accent diamond. All voice lives in `./lightning.css`.
 */
export function MeyLightningDivider({ element = "lightning", color, className, style }: MeyDividerImplProps) {
  const theme = useMeyElementTheme(element);
  const vars: CSSProperties = color ? ({ "--mey-divider-color": color } as CSSProperties) : {};
  return (
    <div
      className={["mey-divider", "mey-divider--lightning", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...vars, ...style }}
      data-mey-divider
      data-element={element}
      data-mode={theme.mode}
      role="separator"
      aria-hidden="true"
    >
      <span className="mey-divider__rule" />
      <span className="mey-divider__mark" />
      <span className="mey-divider__rule" />
    </div>
  );
}
