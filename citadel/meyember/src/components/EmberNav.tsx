"use client";

import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_HREFS, NAV_LABELS, seatForPath } from "@/lib/site";

/** Plain next/link passthrough for the axial bar's link contract. */
function EmberNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

/**
 * EmberNav — the axial eye row. Seven eyes, ember origin seating, the
 * open page's eye enthroned in the middle with its plate label; flank
 * labels name their pages. One eye per direction.
 */
export default function EmberNav() {
  const pathname = usePathname() ?? "/";
  const seat = seatForPath(pathname);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <MeyAxialNav
      element="ember"
      origin="sun"
      value={seat.element}
      label="MeyEmber — seven directions"
      labels={NAV_LABELS}
      hrefs={NAV_HREFS}
      isActive={isActive}
      LinkComponent={EmberNavLink}
    />
  );
}
