"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import FooterAccount from "./FooterAccount";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — theme scope + the axial seat nav. The nav
 * slot is AppSeatNav: a MeyAxialNav (origin="sun") with the FULL
 * seven-eye row. Fill its hrefs/labels maps with this app's direction
 * pages; never hand-roll a nav bar, never subset the row, and never
 * override dock positioning with !important CSS. Eyes only: the nav
 * row carries no sign-out/account or mode controls — those live in
 * page/footer/settings surfaces (AppSeatNav is copied verbatim from
 * templates/app, so scaffold output is eyes-only by construction).
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="observatory"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="flex flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm">
          <p className="m-0" style={{ color: "var(--mey-text-muted)" }}>
            {SITE.name} — {SITE.tagline}
          </p>
          <FooterAccount />
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
