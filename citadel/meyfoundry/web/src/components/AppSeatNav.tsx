"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";
import { SEATS, isSeatActive } from "@/lib/site";

/**
 * AppSeatNav — MeyFoundry's top-level nav: a `MeyAxialNav` with the
 * FULL seven-eye row filled with the factory's pages, eyes only (no
 * end-of-row slot — account and mode controls live in the footer).
 * The earth eye stays enthroned centre on every page: this is the
 * earth enterprise's seat, and the catalogue is its heart.
 * Active state derives from the pathname.
 */

export const FOUNDRY_HREFS: Partial<Record<MeyElement, string>> = {
  sun: SEATS.sun.href,
  fire: SEATS.fire.href,
  air: SEATS.air.href,
  water: SEATS.water.href,
  earth: SEATS.earth.href,
  sky: SEATS.sky.href,
  abyss: SEATS.abyss.href,
};

export const FOUNDRY_LABELS: Partial<Record<MeyElement, string>> = {
  sun: SEATS.sun.label,
  fire: SEATS.fire.label,
  air: SEATS.air.label,
  water: SEATS.water.label,
  earth: SEATS.earth.label,
  sky: SEATS.sky.label,
  abyss: SEATS.abyss.label,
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

export function AppSeatNav({
  label,
  LinkComponent = SeatNavLink,
}: AppSeatNavProps) {
  const pathname = usePathname() ?? "/";
  const derivedIsActive = (href: string) => isSeatActive(pathname, href);

  return (
    <MeyAxialNav
      element="earth"
      origin="sun"
      value="earth"
      hrefs={FOUNDRY_HREFS}
      labels={FOUNDRY_LABELS}
      isActive={derivedIsActive}
      label={label}
      LinkComponent={LinkComponent}
    />
  );
}
