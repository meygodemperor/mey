"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MeyAxialNav, MeyShell, MeyWordmark, type MeyCoreElement } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import ModeSwitcher from "./ModeSwitcher";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one mint theme scope for the whole console, mounted ONCE in
 * the root layout. The coin wordmark + a ruled ledger nav on top; the
 * footer carries the mode switch and the simulated-money disclaimer.
 */
/**
 * Page → enthroned eye, from the kit's own sun origin seat row only.
 * Owner law: the action nav never carries custom elements — origin is
 * always one of the two kit origins ("sun" | "lightning"), and the row
 * is the origin's base seating. Centre carries the tag plate; flanks
 * are plain text below their eyes. Display only: items stay plain links.
 */
const AXIAL_HREFS: Partial<Record<MeyCoreElement, string>> = {
  sun: "/",
  fire: "/checkout",
  water: "/payments",
  air: "/webhooks",
  earth: "/payouts",
  abyss: "/disputes",
  sky: "/reconciliation",
};
const AXIAL_LABELS: Partial<Record<MeyCoreElement, string>> = {
  sun: "Console",
  fire: "Checkout",
  water: "Payments",
  air: "Webhooks",
  earth: "Payouts",
  abyss: "Disputes",
  sky: "Reconciliation",
};

function enthronedFor(pathname: string): MeyCoreElement {
  if (pathname.startsWith("/checkout")) return "fire";
  if (pathname.startsWith("/payments")) return "water";
  if (pathname.startsWith("/webhooks")) return "air";
  if (pathname.startsWith("/payouts")) return "earth";
  if (pathname.startsWith("/disputes")) return "abyss";
  if (pathname.startsWith("/reconciliation")) return "sky";
  return "sun";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const enthroned = enthronedFor(pathname);
  return (
    <MeyShell
      theme="mint"
      pwa={<MeyPwaMount />}
      nav={() => (
        <header
          className="border-b"
          style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)" }}
        >
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2" aria-label="MeyPay console home">
              <MeyWordmark element="coin" name={SITE.name.replace(/^Mey/, "")} />
            </Link>
            <span
              className="hidden font-mono text-[0.62rem] font-bold tracking-[0.18em] uppercase lg:inline"
              style={{ color: "var(--mey-text-muted)" }}
            >
              Simulated provider · no real money
            </span>
            <div className="ml-auto flex items-center gap-4">
              <Link
                href="/settings"
                aria-current={pathname.startsWith("/settings") ? "page" : undefined}
                className="font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase"
                style={{ color: pathname.startsWith("/settings") ? "var(--mey-accent)" : "var(--mey-text-muted)" }}
              >
                Settings
              </Link>
              <ModeSwitcher />
            </div>
          </div>
          {/* Action nav, MeyAvatar pattern: the enthroned centre item carries
              the bottom tag plate; flank items are plain text below their
              eyes. Display only — every item is still a plain link. */}
          <div className="mx-auto w-full max-w-6xl px-4 pb-2 sm:px-6">
            <MeyAxialNav
              element="sun"
              origin="sun"
              inline
              value={enthroned}
              hrefs={AXIAL_HREFS}
              labels={AXIAL_LABELS}
              label="MeyPay console"
              LinkComponent={Link}
              isActive={(href) => (href === "/" ? pathname === "/" : pathname.startsWith(href))}
            />
          </div>
        </header>
      )}
      footer={() => (
        <footer className="border-t px-6 py-10" style={{ borderColor: "var(--mey-line)" }}>
          <div className="mx-auto grid w-full max-w-6xl gap-8 sm:grid-cols-[1.3fr_1fr]">
            <div>
              <MeyWordmark element="coin" name={SITE.name.replace(/^Mey/, "")} />
              <p className="mt-3 max-w-md text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {SITE.description}
              </p>
            </div>
            <div className="grid content-start gap-3">
              <p className="font-mono text-[0.68rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                Workshop light — mint dark or ledger paper
              </p>
              <ModeSwitcher />
              <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                Test cards script every outcome. Webhooks are HMAC-signed, deduped by event id, and only ever move
                payments along legal edges.
              </p>
            </div>
          </div>
          <p className="mx-auto mt-8 w-full max-w-6xl font-mono text-[0.68rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            © MeyPay — a Mey enterprise · amounts in minor units · ledger entries are append-only
          </p>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
