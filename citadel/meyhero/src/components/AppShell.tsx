"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { MeyShell } from "@meymatrix/ui";
import { HeroNav } from "./HeroNav";
import HeroAccountBar from "./HeroAccountBar";
import { HeroStage } from "./HeroStage";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one water theme scope for the whole app, mounted ONCE in the
 * root layout. Identity (water element) comes from the pack metadata;
 * the composite night-sky stage mounts here. (No customize panel — the
 * owner retired it; the stage runs its canonical defaults.)
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="water"
      cssVars={
        {
          // Host-loaded faces the pack names but the kit font catalog does
          // not vend (Exo 2 body, Philosopher hero — the live MeyHero fonts).
          "--font-body": '"Exo 2", "Space Grotesk", system-ui, sans-serif',
          "--font-hero": '"Philosopher", Georgia, serif',
          "--mey-font-hero": '"Philosopher", Georgia, serif',
        } as React.CSSProperties
      }
      background={<HeroStage />}
      pwa={<MeyPwaMount />}
      nav={() => <HeroNav />}
      footer={() => (
        <footer
          className="relative z-10 border-t px-6 pb-32 pt-12 text-center sm:pb-12"
          style={{ borderColor: "var(--mey-line)" }}
        >
          {/* Account + Deep/Ice mode controls live here in the footer
              surface — the axial nav row above carries eyes only. */}
          <nav aria-label="MeyHero League" className="mb-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link
              href="/league"
              className="font-label text-[0.62rem] font-bold tracking-[0.18em] uppercase underline underline-offset-4"
              style={{ color: "var(--mey-accent)" }}
            >
              MeyHero League
            </Link>
            <Link
              href="/presentations/introduction"
              className="font-label text-[0.62rem] font-bold tracking-[0.18em] uppercase underline underline-offset-4"
              style={{ color: "var(--mey-accent)" }}
            >
              League introduction
            </Link>
          </nav>
          <div className="mb-5 flex justify-center">
            <HeroAccountBar />
          </div>
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Deeds, not follows. The eye sees what you do.
          </p>
          <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)", opacity: 0.75 }}>
            © 2026 MeyHero — ranked by verified deeds, audited by neighbours.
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
