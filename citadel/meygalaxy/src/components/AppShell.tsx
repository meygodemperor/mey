"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { AppSeatNav } from "./AppSeatNav";
import AccountBar from "./AccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — theme scope + the axial seat nav. The nav
 * slot is AppSeatNav: a MeyAxialNav with MeyGalaxy's tree eye enthroned
 * centre and the FULL seven-eye row (Worlds/Probes/Simulate/Galaxy/
 * Missions/Research/Settings). Eyes only: the nav row carries no
 * sign-out/account or mode controls — those live in the footer
 * account bar (AccountBar, every page) and the settings seat.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="probe"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => <AccountBar />}
    >
      {children}
    </MeyShell>
  );
}
