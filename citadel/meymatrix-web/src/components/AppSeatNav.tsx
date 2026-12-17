"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";
import { NAV_HREFS, NAV_LABELS, seatForPath } from "@/lib/site";

/**
 * AppSeatNav — the axial eye row, eyes only (owner law: no sign-out,
 * no mode switcher, never `rightSlot` — those live in the footer
 * account bar and the Settings seat).
 *
 * MeyMatrix rides the LIGHTNING axial row — the kit row that seats
 * shadow — with the shadow element voicing the bar. The home board
 * wears shadow, so on `/` the shadow eye enthrones in the centre;
 * each open seat swaps its own eye to the centre in turn.
 */
function MatrixNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

export function AppSeatNav({
  LinkComponent,
}: {
  /** Framework link component. Defaults to next/link. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
} = {}) {
  const pathname = usePathname() ?? "/";
  const seat = seatForPath(pathname);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <MeyAxialNav
      element="shadow"
      origin="lightning"
      value={seat.element as MeyElement}
      label="MeyMatrix — seven seats, shadow enthroned on the board"
      labels={NAV_LABELS}
      hrefs={NAV_HREFS}
      isActive={isActive}
      LinkComponent={LinkComponent ?? MatrixNavLink}
    />
  );
}
