"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyCoreElement, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";

/**
 * GalaxySeatNav — MeyGalaxy's top-level nav: a MeyAxialNav on the
 * lightning-origin row with the TREE eye enthroned at centre on every
 * page (`value="tree"` + an explicit tree-centred `order`). The seven
 * eyes map to the seven seats: Worlds, Probes, Simulate, Galaxy
 * (dashboard, centre), Missions, Research, Settings.
 *
 * Eyes only (owner law): no rightSlot, no account or mode controls in
 * the row — those live in the footer account bar and the settings seat.
 */

const GALAXY_ORDER: MeyCoreElement[] = ["abyss", "cross", "wheel", "tree", "lightning", "shadow", "sky"];

export const GALAXY_HREFS: Partial<Record<MeyElement, string>> = {
  abyss: "/worlds",
  cross: "/probes",
  wheel: "/simulate",
  tree: "/dashboard",
  lightning: "/missions",
  shadow: "/research",
  sky: "/settings",
};

export const GALAXY_LABELS: Partial<Record<MeyElement, string>> = {
  abyss: "Worlds",
  cross: "Probes",
  wheel: "Simulate",
  tree: "Galaxy",
  lightning: "Missions",
  shadow: "Research",
  sky: "Settings",
};

function SeatNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

export interface AppSeatNavProps {
  LinkComponent?: ComponentType<MeyNavLinkProps>;
}

export function AppSeatNav({ LinkComponent = SeatNavLink }: AppSeatNavProps) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <MeyAxialNav
      origin="lightning"
      order={GALAXY_ORDER}
      value="tree"
      hrefs={GALAXY_HREFS}
      labels={GALAXY_LABELS}
      isActive={isActive}
      label="MeyGalaxy seats"
      LinkComponent={LinkComponent}
    />
  );
}
