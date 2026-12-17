"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import FoundryAccountBar from "./FoundryAccountBar";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one `earth` theme scope for the whole app, mounted ONCE
 * in the root layout. The axial nav is the top-level chrome (desktop
 * top bar, mobile bottom dock): full seven-eye row, eyes only, earth
 * enthroned centre. Account + mode controls live in this footer
 * surface, never in the nav row.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="earth"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav label="MeyFoundry" />}
      footer={() => (
        <footer
          className="relative z-10 border-t px-6 pb-32 pt-12 text-center sm:pb-12"
          style={{ borderColor: "var(--mey-line)" }}
        >
          <div className="mb-5 flex justify-center">
            <FoundryAccountBar />
          </div>
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {SITE.name} — Superhero Gadgets &amp; Suits. Set up the first fabrication factory.
          </p>
          <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)", opacity: 0.75 }}>
            Earth enterprise · Equipment layer · a Mey enterprise.
          </p>
        </footer>
      )}
    >
      {/* Axial clearance: the fixed eye row sits top-centre on sm+ and as a
          bottom dock on mobile (kit default posture). */}
      <div className="pb-28 sm:pb-0">{children}</div>
    </MeyShell>
  );
}
