"use client";

import type { ReactNode } from "react";
import { MeyShell, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import FoundryNav from "./FoundryNav";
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
      theme="earth"
      pwa={<MeyPwaMount />}
      nav={() => (
        <div data-foundry-nav="" className="flex flex-col items-center gap-2 px-4 pt-3">
          <MeyWordmark element="earth" name={SITE.name.replace(/^Mey/, "")} />
          <FoundryNav />
        </div>
      )}
      footer={() => (
        <footer className="px-6 py-6 text-sm opacity-70">
          <p>{SITE.name} — a Mey enterprise.</p>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
