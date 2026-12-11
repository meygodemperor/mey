"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";

/**
 * AppShell — one theme scope for the whole app, mounted ONCE in the root
 * layout. Swap the pack by changing `theme` and the matching
 * `@import "@meymatrix/ui/themes/<pack>"` in globals.css.
 *
 * Static variant: no auth, no proxy. Seat variant: add src/proxy.ts
 * (see meyavatar) and the @meymatrix/auth wiring.
 */
export function AppShell({ children }: { children: ReactNode }) {
  // Full-bleed editor frame: no shell nav/footer — the workbench owns
  // the whole viewport (title bar, activity bar, panes, status bar).
  // No PwaMount: its install banner would cover the status bar on every
  // load of this recreation (loop round 7 fidelity decision).
  return (
    <MeyShell theme="darkplus" skipLink={false}>
      {children}
    </MeyShell>
  );
}
