"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MeyShell, MeyWordmark } from "@meymatrix/ui";
import { NAV_ITEMS, SITE } from "@/lib/site";
import ModeSwitcher from "./ModeSwitcher";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — one chart theme scope for the whole app, mounted ONCE in
 * the root layout. The ink-teal instrument header carries the compass
 * wordmark and the four bearings; content is a scrolling chart sheet.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="chart"
      pwa={<MeyPwaMount />}
      nav={() => <AtlasHeader />}
      footer={() => (
        <footer
          className="border-t px-6 py-14"
          style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-nav-bg)" }}
        >
          <div className="mx-auto grid w-full max-w-6xl gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <MeyWordmark element="compass" name={SITE.mark} />
              <p className="mt-3 max-w-xs text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {SITE.description}
              </p>
              <p className="mt-4 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>
                {SITE.tagline}
              </p>
              <div className="mt-5 grid gap-2">
                <p className="font-mono text-[0.68rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  Chart light
                </p>
                <ModeSwitcher />
              </div>
            </div>
            <nav aria-label="Bearings" className="grid content-start gap-2">
              <p className="text-sm font-semibold">Bearings</p>
              {NAV_ITEMS.map((item) => (
                <Link key={item.href} href={item.href} className="font-mono text-xs tracking-[0.14em] uppercase transition hover:opacity-100" style={{ color: "var(--mey-text-muted)" }}>
                  {item.bearing} — {item.label}
                </Link>
              ))}
            </nav>
            <div className="grid content-start gap-2">
              <p className="text-sm font-semibold">Instruments</p>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Places by Nominatim, skies by Open-Meteo, photographs by Wikimedia Commons, country facts from the REST Countries dataset, exchange by Frankfurter. Every instrument fails soft — a dead source marks its plate and the chart sails on.
              </p>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Trips live on this device first and converge with Supabase; edits stream live into any other open session.
              </p>
            </div>
          </div>
          <p className="mx-auto mt-12 w-full max-w-6xl font-mono text-[0.68rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            © MeyAtlas — a Mey enterprise · Fix every pin before you trust it
          </p>
        </footer>
      )}
    >
      <div data-atlas-content>{children}</div>
    </MeyShell>
  );
}

function AtlasHeader() {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{
        borderColor: "var(--mey-line-strong)",
        background: "var(--mey-nav-bg)",
        boxShadow: "var(--mey-nav-shadow)",
        paddingTop: "env(safe-area-inset-top)",
      }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-3">
        <Link href="/" aria-label="MeyAtlas home" className="shrink-0">
          <MeyWordmark element="compass" name={SITE.mark} />
        </Link>
        <nav aria-label="MeyAtlas bearings" className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="px-3 py-2 font-mono text-[0.72rem] font-bold tracking-[0.16em] uppercase transition"
              style={
                isActive(item.href)
                  ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderRadius: 2 }
                  : { color: "var(--mey-text-muted)", borderRadius: 2 }
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
