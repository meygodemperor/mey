import type { CSSProperties } from "react";

export interface MeyPageChromeProps {
  /**
   * The page owns the viewport (gateway, auth): the persistent shell drops
   * its nav-clearance padding via `:has()` — no remount, no second commit.
   */
  fullBleed?: boolean;
  /** Hide the persistent nav rail (standalone pages). CSS-only, stays mounted. */
  hideNav?: boolean;
  /** Reveal the persistent footer (landing only). Hidden by default. */
  showFooter?: boolean;
  /** The page carries a FAB rail — the shell reserves its clearance. */
  fabs?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyPageChrome — per-page chrome for a hoisted (layout-level) `MeyShell`.
 *
 * A zero-size marker the shell's `:has()` rules read on the server render,
 * so chrome applies before first paint: no provider remount, no background
 * restart, no nav/footer teardown on navigation. Pure static markup — safe
 * in server components.
 */
export function MeyPageChrome({ fullBleed, hideNav, showFooter, fabs, className, style }: MeyPageChromeProps) {
  return (
    <div
      data-mey-page-chrome
      data-full-bleed={fullBleed ? "" : undefined}
      data-hide-nav={hideNav ? "" : undefined}
      data-show-footer={showFooter ? "" : undefined}
      data-page-fabs={fabs ? "" : undefined}
      aria-hidden="true"
      className={className}
      style={{ display: "contents", ...style }}
    />
  );
}
