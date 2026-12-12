"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { WorkspaceProvider } from "@/lib/workspace";
import { AppSeatNav } from "./AppSeatNav";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — theme scope + the axial seat nav. The nav
 * slot is AppSeatNav: a MeyAxialNav (origin="sun") with the FULL
 * seven-eye row. Fill its hrefs/labels maps with this app's direction
 * pages; never hand-roll a nav bar, never subset the row, and never
 * override dock positioning with !important CSS.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="orrery"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="px-6 py-6 text-sm opacity-70">
          <p>{SITE.name} — a Mey enterprise.</p>
        </footer>
      )}
    >
      <WorkspaceProvider>{children}</WorkspaceProvider>
    </MeyShell>
  );
}
