"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { MeyShell, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import ModeSwitcher from "./ModeSwitcher";
import MeyPwaMount from "./pwa/MeyPwaMount";
import HeroixNav from "./HeroixNav";

/**
 * AppShell — one pow theme scope for the whole app, mounted ONCE in the root
 * layout. The nav is the axial navbar (MeyAvatar pattern): five proper eyes,
 * current page enthroned centre with its tag plate. It is the nav bar —
 * there is no separate bottom action bar.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="pow"
      pwa={<MeyPwaMount />}
      nav={() => (
        <div data-heroix-nav>
          <HeroixNav />
        </div>
      )}
      footer={() => (
        <footer
          className="flex flex-wrap items-center justify-between gap-3 px-6 py-8 text-sm"
          style={{ color: "var(--mey-text-muted)" }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <MeyWordmark element="burst" name={SITE.name.replace(/^Mey/, "")} />
            <p className="m-0">
              {SITE.name} — a Mey enterprise. {SITE.tagline}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ModeSwitcher />
            <p className="m-0 font-mono text-xs tracking-widest uppercase">
              Impact is minted from the ledger — never typed in
            </p>
          </div>
        </footer>
      )}
    >
      <div className="hx-content">{children}</div>
    </MeyShell>
  );
}
