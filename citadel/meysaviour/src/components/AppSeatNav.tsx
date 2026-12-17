"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyCoreElement, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";

/**
 * SaviourSeatNav — MeySaviour's top-level nav: a MeyAxialNav on the
 * lightning-origin row with the CROSS eye enthroned at centre on every
 * page (`value="cross"` + an explicit cross-centred `order`; the
 * meygalaxy tree pattern). The seven eyes map to the seven seats:
 * Ops dashboard, Teams board, Incidents, Saviour home (centre),
 * Shelters, Ledger, Report.
 *
 * Eyes only (owner law): no rightSlot, no account or mode controls in
 * the row — those live in the footer account bar.
 */

const SAVIOUR_ORDER: MeyCoreElement[] = ["abyss", "wheel", "lightning", "cross", "tree", "shadow", "sky"];

export const SAVIOUR_HREFS: Partial<Record<MeyElement, string>> = {
  abyss: "/dashboard",
  wheel: "/deployments",
  lightning: "/incidents",
  cross: "/",
  tree: "/shelters",
  shadow: "/ledger",
  sky: "/report",
};

export const SAVIOUR_LABELS: Partial<Record<MeyElement, string>> = {
  abyss: "Ops",
  wheel: "Teams",
  lightning: "Incidents",
  cross: "Saviour",
  tree: "Shelters",
  shadow: "Ledger",
  sky: "Report",
};

function SeatNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

export interface AppSeatNavProps {
  LinkComponent?: ComponentType<MeyNavLinkProps>;
}

export function AppSeatNav({ LinkComponent = SeatNavLink }: AppSeatNavProps) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <MeyAxialNav
      origin="lightning"
      order={SAVIOUR_ORDER}
      value="cross"
      hrefs={SAVIOUR_HREFS}
      labels={SAVIOUR_LABELS}
      isActive={isActive}
      label="MeySaviour seats"
      LinkComponent={LinkComponent}
    />
  );
}
