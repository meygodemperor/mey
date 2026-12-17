"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import ModeSwitcher from "./ModeSwitcher";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — charge theme scope + the axial seat nav
 * with lightning enthroned at centre. Eyes only: the nav row carries
 * the seven eyes and the centre plate, nothing else — the mode
 * switcher lives in this footer account bar, sign-out on /settings.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="charge"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="flex flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm">
          <p className="m-0" style={{ color: "var(--mey-text-muted)" }}>
            {SITE.name} — a Mey enterprise. {SITE.tagline}
          </p>
          <ModeSwitcher />
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
