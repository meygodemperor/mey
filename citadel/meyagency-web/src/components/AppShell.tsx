"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import "@/lib/register-fire-modes";
import { AgencyNav } from "./AgencyNav";
import AccountBar from "./AccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — theme scope + the axial seat nav. The nav
 * slot is AgencyNav: a MeyAxialNav with FIRE enthroned (explicit order
 * row) over the FULL seven-eye row. Never hand-roll a nav bar, never
 * subset the row, never override dock positioning with !important CSS.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="arcade"
      pwa={<MeyPwaMount />}
      nav={() => <AgencyNav />}
      footer={() => (
        <footer className="px-6 py-6 text-sm opacity-70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {SITE.name} — the fire enterprise (Layer: Play). Points are in-app only:
              no crypto, no cash value.
            </p>
            <AccountBar />
          </div>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
