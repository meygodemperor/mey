"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { MeyShell, MeyWordmark } from "@meymatrix/ui";
import { SEAT_LIST, SITE } from "@/lib/site";
import EmberNav from "./EmberNav";
import ModeSwitcher from "./ModeSwitcher";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one furnace theme scope for the whole app, mounted ONCE
 * in the root layout. The axial eye-row nav (fixed top on desktop,
 * bottom dock on mobile) owns navigation; content clearance lives in
 * globals.css.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="furnace"
      pwa={<MeyPwaMount />}
      nav={() => <EmberNav />}
      footer={() => (
        <footer
          className="border-t px-6 py-14"
          style={{ borderColor: "var(--mey-line)", background: "color-mix(in srgb, var(--mey-surface) 55%, transparent)" }}
        >
          <div className="mx-auto grid w-full max-w-6xl gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <MeyWordmark element="ember" name={SITE.mark} />
              <p className="mt-3 max-w-xs text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {SITE.description}
              </p>
              <p className="mt-4 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>
                {SITE.tagline}
              </p>
              <div className="mt-5 grid gap-2">
                <p className="font-mono text-[0.68rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  Workshop light
                </p>
                <ModeSwitcher />
              </div>
            </div>
            <nav aria-label="The seven directions" className="grid content-start gap-2">
              <p className="text-sm font-semibold">Seven directions</p>
              {SEAT_LIST.map((s) => (
                <Link key={s.href} href={s.href} className="text-sm transition hover:opacity-100" style={{ color: "var(--mey-text-muted)" }}>
                  {s.direction} — {s.label}
                </Link>
              ))}
            </nav>
            <div className="grid content-start gap-2">
              <p className="text-sm font-semibold">Opening hours</p>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Mon–Fri 08:00–20:00 · Sat 09:00–18:00 · Sun stewards only. Forge work needs a signed-off induction; everything else needs a booking and clean shoes.
              </p>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                The members, bays and ledger are fictional. The persistence is not — borrow a tool and it stays borrowed.
              </p>
            </div>
          </div>
          <p className="mx-auto mt-12 w-full max-w-6xl text-xs" style={{ color: "var(--mey-text-muted)" }}>
            © Season 3 of the workshop · {SITE.name} — a Mey enterprise. Wipe down, sign the ledger, shelf by asset code.
          </p>
        </footer>
      )}
    >
      <div data-ember-content>{children}</div>
    </MeyShell>
  );
}
