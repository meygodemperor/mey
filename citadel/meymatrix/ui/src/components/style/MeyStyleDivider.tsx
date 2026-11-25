"use client";

import type { MeyDividerImplProps } from "../MeyDivider";
import { useMeyElementTheme } from "../../brand/MeyMode";
import "./MeyStyleDivider.css";

/** 12-point comic starburst (outer r=46, inner r=33), origin-centered. */
const STAR =
  "M 0,-46 L 8.5,-31.9 L 23,-39.8 L 23.3,-23.3 L 39.8,-23 L 31.9,-8.5 L 46,0 L 31.9,8.5 " +
  "L 39.8,23 L 23.3,23.3 L 23,39.8 L 8.5,31.9 L 0,46 L -8.5,31.9 L -23,39.8 L -23.3,23.3 " +
  "L -39.8,23 L -31.9,8.5 L -46,0 L -31.9,-8.5 L -39.8,-23 L -23.3,-23.3 L -23,-39.8 L -8.5,-31.9 Z";

/**
 * MeyStyleDivider — the `style` element's divider mark: scissors over a comic
 * starburst, flanked by speed-line rules. The hair motif replaces the
 * element-glyph frieze; all voice lives in the CSS.
 */
export function MeyStyleDivider({ className, style }: MeyDividerImplProps) {
  const theme = useMeyElementTheme("style");
  return (
    <div
      className={["kk-style-divider", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-element="style"
      role="separator"
      aria-hidden="true"
    >
      <span className="kk-style-divider-rule kk-style-divider-rule--l" />
      <svg className="kk-style-divider-mark" viewBox="0 0 200 110">
        <g transform="translate(100,55)">
          <path className="kk-style-divider-burst" d={STAR} />

          {/* Scissors (24-box icon, centred) */}
          <g transform="translate(-30 -30) scale(2.5)">
            <g className="kk-style-divider-scissors-body">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M20 4 L8.12 15.88" />
              <path d="M14.47 14.47 L20 20" />
              <path d="M8.12 8.12 L12 12" />
            </g>
          </g>

          <g className="kk-style-divider-ticks">
            <path d="M -74 0 L -60 0" />
            <path d="M 60 0 L 74 0" />
            <path d="M -68 14 L -58 9" />
            <path d="M 68 -14 L 58 -9" />
          </g>
        </g>
      </svg>
      <span className="kk-style-divider-rule kk-style-divider-rule--r" />
    </div>
  );
}
