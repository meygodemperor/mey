"use client";

import type { ReactNode } from "react";
import { MeyHashScroll, MeyShell, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one theme scope for the whole app, mounted ONCE in the root
 * layout. Swap the pack by changing `theme` and the matching
 * `@import "@meymatrix/ui/themes/<pack>"` in globals.css.
 *
 * Static variant: no auth, no proxy. Seat variant: scaffold with
 * `node scripts/new-app.mjs <slug> --seat` — the generator installs
 * src/proxy.ts, the auth routes, guarded prefixes, and a seat AppShell
 * whose nav slot is AppSeatNav (full seven-eye row; never hand-roll nav).
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="porcelain"
      pwa={<MeyPwaMount />}
      nav={() => (
        <header className="flex items-center justify-between px-6 py-4">
          <MeyWordmark element="sun" name={SITE.name.replace(/^Mey/, "")} />
        </header>
      )}
      footer={() => (
        <footer className="px-6 py-6 text-sm opacity-70">
          <p>{SITE.name} — a Mey enterprise.</p>
        </footer>
      )}
    >
      <MeyHashScroll />
      {children}
    </MeyShell>
  );
}
