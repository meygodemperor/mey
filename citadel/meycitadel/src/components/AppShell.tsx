"use client";

import type { ReactNode } from "react";
import { MeyHashScroll, MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import AccountBar from "./AccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — the cloister theme scope + the axial seat
 * nav. The nav slot is AppSeatNav: MeyAxialNav, eyes only, AIR
 * enthroned at centre. Account and Night/Dawn controls live in the
 * footer AccountBar, never in the nav row.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="cloister"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="px-6 py-6 text-sm opacity-80">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {SITE.name} — the air enterprise (Layer: Renewal). Superhero sanctuaries;
              the first stands in Cape Town.
            </p>
            <AccountBar />
          </div>
        </footer>
      )}
    >
      <MeyHashScroll />
      {children}
    </MeyShell>
  );
}
