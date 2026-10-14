"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MeyShell, type MeyNavLinkProps } from "@meygod/core";
import {
  MEYCULT_CONFIG,
  MeyCultNav,
  MeyOwnerTagProvider,
} from "@meycult/core";
import MeyAppFooter from "./MeyAppFooter";

function AppLink({ href, className, style, children, ...rest }: MeyNavLinkProps) {
  return (
    <Link href={href} className={className} style={style} {...rest}>
      {children}
    </Link>
  );
}

export interface SiteShellProps {
  /** Cult canon id owning this page. Omit for `/` (MeyCult itself). */
  cult?: string;
  /** Hide nav + footer chrome (kiosk pages like /bazaar/unveil). Default true. */
  chrome?: boolean;
  children: ReactNode;
}

/**
 * SiteShell — every @meycult/app page renders inside this: owner tag,
 * MeyShell (customize engine + ambient background + PWA), multi-eye nav,
 * footer. The center eye follows the owning cult.
 */
export default function SiteShell({ cult, chrome = true, children }: SiteShellProps) {
  const path = usePathname();
  return (
    <MeyOwnerTagProvider cult={cult}>
      <MeyShell
        config={MEYCULT_CONFIG}
        pwa
        nav={
          chrome
            ? ({ motion, brand }) => (
                <MeyCultNav motion={motion} brand={brand} LinkComponent={AppLink} path={path} />
              )
            : undefined
        }
        footer={chrome ? () => <MeyAppFooter /> : undefined}
        floatingCustomize={false}
        showCustomizeTab={false}
      >
        {/* Fixed-nav clearance, applied once for every page: desktop nav is
          top-fixed (bar + hanging center plate ≈ 192px); mobile nav is a
          bottom dock, so no top space there. Kiosk pages (no chrome, no
          nav) get no clearance. */}
        {chrome ? <div className="pt-0 sm:pt-48">{children}</div> : children}
      </MeyShell>
    </MeyOwnerTagProvider>
  );
}
