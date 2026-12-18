"use client";

import type { ReactNode } from "react";
import { MeyShell } from "../shell/MeyShell";

export interface MeySlideshowShellProps {
  /** Theme pack id bound for the deck (e.g. "way"). Identity comes
   * from the pack metadata. */
  theme: string;
  /** PWA mount slot (kit MeyPwaMount/registerMeyFlush wiring). */
  pwa?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * MeySlideshowShell — chromeless full-viewport shell for decks:
 * MeyShell with no nav, no footer, no skip link, no ambient
 * background slot. Mount at a route outside the app's site shell
 * (its own route group) and put a MeySlideshow inside. Apps whose
 * root layout always wraps a shell should use MeySlideshow's
 * `fullscreen` mode instead — the fixed deck covers app chrome
 * (footer, account bars, install banner) without restructuring
 * layouts.
 */
export function MeySlideshowShell({ theme, pwa, className, children }: MeySlideshowShellProps) {
  return (
    <MeyShell theme={theme} main={false} skipLink={false} className={className} pwa={pwa}>
      {children}
    </MeyShell>
  );
}
