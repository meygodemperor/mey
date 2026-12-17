"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MeyButton, MeyNav, MeyShell, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell — Vercel-grade restraint: hairline top nav (wordmark left,
 * section links, auth actions right), one black canvas, mega footer.
 * (Loop-test app kept running per owner; built on the MeyDelta recreation.)
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  return (
    <MeyShell
      theme="geist"
      pwa={<MeyPwaMount />}
      nav={() => (
        <MeyNav
          element="delta"
          logo={<MeyWordmark element="delta" name={SITE.name.replace(/^Mey/, "")} />}
          items={[
            { label: "Deployments", href: "/deployments" },
            { label: "Insights", href: "/insights" },
            { label: "Pricing", href: "/pricing" },
            { label: "Docs", href: "/docs" },
          ]}
          activeHref={pathname}
          rightSlot={
            <span className="flex items-center gap-2">
              <MeyButton size="sm" variant="ghost">Log in</MeyButton>
              <MeyButton size="sm">Sign up</MeyButton>
            </span>
          }
        />
      )}
      footer={() => (
        <footer className="border-t px-6 py-14" style={{ borderColor: "var(--mey-line)" }}>
          <div className="mx-auto grid w-full max-w-6xl gap-10 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <MeyWordmark element="delta" name={SITE.name.replace(/^Mey/, "")} />
              <p className="mt-3 max-w-xs text-sm opacity-70">
                The deployment platform for the agentic age. Push code — we handle the rest of the internet.
              </p>
            </div>
            {[
              { title: "Product", links: ["Deployments", "Insights", "Pricing", "Changelog"] },
              { title: "Resources", links: ["Docs", "Templates", "Guides", "Status"] },
              { title: "Company", links: ["About", "Careers", "Contact", "Legal"] },
            ].map((col) => (
              <nav key={col.title} aria-label={col.title} className="grid content-start gap-2">
                <p className="text-sm font-semibold">{col.title}</p>
                {col.links.map((l) => (
                  <a key={l} href="#" className="text-sm opacity-70 transition hover:opacity-100">{l}</a>
                ))}
              </nav>
            ))}
          </div>
          <p className="mx-auto mt-12 w-full max-w-6xl text-xs opacity-50">© 2026 MeyDelta Systems — a loop-test recreation. All deployments fictional, all deploys instant.</p>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
