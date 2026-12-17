"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { AppSeatNav } from "./AppSeatNav";
import AccountBar from "./AccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — depot theme scope + the axial seat nav with
 * the cross eye enthroned. Eyes only in the nav row; sign-out and the
 * mode switcher ride the footer account bar on every page.
 *
 * Guarded seat routes (/dashboard, /deployments) live behind login via
 * src/proxy.ts; keep PROTECTED_PREFIXES in sync with
 * MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="depot"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="mx-auto w-full max-w-6xl px-6 pb-10 pt-2">
          <AccountBar />
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
