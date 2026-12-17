"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import AccountBar from "./AccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — aperture theme scope + the axial seat nav
 * (element="wheel", origin sun, FULL seven-eye row, eyes only: no
 * sign-out or mode controls in the row — those live in the footer
 * account bar). The PWA prompt is the kit's MeyPwaPrompt via
 * MeyPwaMount (template copy, top-anchored below safe-area + nav).
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="aperture"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="flex flex-col items-center gap-3 px-6 py-6 text-sm">
          <AccountBar />
          <p className="opacity-70">
            {SITE.name} — a Mey enterprise. {SITE.tagline}
          </p>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
