"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MeyShell } from "@meymatrix/ui";
import { AppSeatNav } from "./AppSeatNav";
import AccountBar from "./AccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — fortress theme scope + the axial seat nav.
 * Full seven-eye row, filled maps, eyes only (no rightSlot): sky wears
 * the Citadel seat (/dashboard) and is enthroned there. Sign-out, mode
 * switch and settings live in the footer AccountBar, never the nav row.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
const HREFS = {
  sun: "/devices",
  fire: "/routines",
  air: "/superium",
  water: "/energy",
  earth: "/homes",
  sky: "/dashboard",
  abyss: "/security",
} as const;

const LABELS = {
  sun: "Devices",
  fire: "Routines",
  air: "Superium",
  water: "Energy",
  earth: "Homes",
  sky: "Citadel",
  abyss: "Security",
} as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  // Sky enthroned: on the public landing (no seat href active) the
  // centre eye is sky; on seat pages it follows the active href.
  const enthroned = pathname === "/" || pathname === "/login" || pathname === "/signup" ? "sky" : undefined;
  return (
    <MeyShell
      theme="fortress"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav hrefs={HREFS} labels={LABELS} value={enthroned} />}
      footer={() => <AccountBar />}
    >
      {children}
    </MeyShell>
  );
}
