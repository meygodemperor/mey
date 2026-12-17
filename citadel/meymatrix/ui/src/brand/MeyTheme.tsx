"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { MeyProvider, useMeyElement } from "../provider/MeyProvider";
import { themeVarsFor, MeyModeProvider, useMeyMode } from "./MeyMode";
import { getMeyTheme, themeIdentity } from "./themes";
import type { MeyMode } from "./types";

export interface MeyThemeProps {
  /** Theme pack id (e.g. "porcelain"). Identity comes from the pack. */
  theme?: string;
  /** Force a mode; clamped to the pack's supported modes. */
  mode?: MeyMode;
  /** Deprecated: explicit identity override. Prefer `theme`. */
  element?: MeyElement;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * MeyTheme — a standalone theme scope for islands and tests. Wraps children
 * in the element provider + mode scope and paints the theme vars (legacy
 * tokens + the L2 bridge) on a `display: contents` root, so any Mey*
 * primitive inside renders correctly outside MeyShell. Nested MeyTheme is
 * a full repaint: its vars win by inheritance for everything inside.
 *
 * Requires a `theme`, an `element`, or an ambient MeyProvider — with none
 * of those it renders children unscoped (primitives that need an element
 * will still throw, exactly as without any provider).
 */
let warnedUnknownTheme = false;

export function MeyTheme({ theme, mode, element, className, style, children }: MeyThemeProps) {
  const metaForWarning = theme ? getMeyTheme(theme) : undefined;
  if (theme && process.env.NODE_ENV !== "production" && !metaForWarning && !warnedUnknownTheme) {
    warnedUnknownTheme = true;
    console.warn(`MeyTheme: unknown theme "${theme}" — falling back to the ambient/default identity.`);
  }
  // Known identity-less packs (neutral) with no ambient provider fall back
  // to sun so primitives inside never throw for lack of an element; unknown
  // packs likewise ignore their cast id and use the same fallback chain.
  const identity =
    element ??
    (metaForWarning ? themeIdentity(theme) : undefined) ??
    useMeyElement() ??
    (theme ? ("sun" as const) : undefined);
  const { mode: ambient } = useMeyMode();
  const meta = theme ? getMeyTheme(theme) : undefined;
  const supported = meta?.modes;
  const requested = mode ?? ambient;
  const resolvedMode: MeyMode =
    supported && !supported.includes(requested) ? supported[0] : requested;

  if (!identity) {
    return (
      <div data-mey-theme={theme} data-mey-mode={resolvedMode} className={className} style={style}>
        {children}
      </div>
    );
  }

  return (
    <MeyProvider element={identity}>
      <MeyModeProvider element={identity} supported={supported} packId={theme} defaultMode={resolvedMode}>
        <div
          data-mey-theme={theme}
          data-element={identity}
          data-mey-mode={resolvedMode}
          className={className}
          style={{ display: "contents", ...themeVarsFor(identity, resolvedMode, theme), ...style }}
        >
          {children}
        </div>
      </MeyModeProvider>
    </MeyProvider>
  );
}
