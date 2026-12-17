"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";

/**
 * AppSeatNav — MeyGateway's top-level nav: a `MeyAxialNav` with
 * `origin="sun"` and the FULL seven-eye row, filled with this app's
 * pages. The enthroned centre eye follows the active page.
 *
 *   sun   → Home        (the awakening hero)
 *   fire  → The Twelve  (the twelve enterprises)
 *   water → The Fund    (pool + interest signup)
 *   air   → The Deck    (the pitch deck)
 *   earth → App Store   (all thirteen apps, prod + dev installs)
 *   sky   → Settings
 *   abyss → The Awakening (about)
 *
 * Community keeps its page (/community) and stays linked from the
 * home sections + footer — the seven-eye row seats the App Store as
 * its own nav item instead.
 */

export const GATEWAY_HREFS: Partial<Record<MeyElement, string>> = {
  sun: "/",
  fire: "/twelve",
  water: "/fund",
  air: "/deck",
  earth: "/store",
  sky: "/settings",
  abyss: "/about",
};

export const GATEWAY_LABELS: Partial<Record<MeyElement, string>> = {
  sun: "Home",
  fire: "The Twelve",
  water: "The Fund",
  air: "The Deck",
  earth: "App Store",
  sky: "Settings",
  abyss: "The Awakening",
};

function SeatNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

export interface AppSeatNavProps {
  /** Accessible label for the nav landmark. */
  label?: string;
  /** Framework link component. Defaults to next/link. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
}

/** Eyes only — owner rule: no controls in the axial nav row. Mode and
 * account controls live in page surfaces (Settings), never here. */
export function AppSeatNav({
  label,
  LinkComponent = SeatNavLink,
}: AppSeatNavProps) {
  const pathname = usePathname() ?? "/";
  const derivedIsActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  const derivedValue = Object.entries(GATEWAY_HREFS).find(([, href]) =>
    href !== undefined && derivedIsActive(href),
  )?.[0] as MeyElement | undefined;

  return (
    <MeyAxialNav
      origin="sun"
      hrefs={GATEWAY_HREFS}
      labels={GATEWAY_LABELS}
      value={derivedValue}
      isActive={derivedIsActive}
      label={label}
      LinkComponent={LinkComponent}
    />
  );
}
