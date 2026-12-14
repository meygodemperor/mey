"use client";

import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SEATS, isSeatActive, seatForPath } from "@/lib/site";

/** Plain framework link passthrough (Avatar pattern, minus second-tap). */
function FoundryNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

/**
 * FoundryNav — the MeyFoundry axial navbar. Bar voiced `element="earth"`;
 * the earth eye stays enthroned centre on every page (the app's seat),
 * sun takes its flank. All seven eyes always present; unlinked seats are
 * select-only until their pages land.
 */
export default function FoundryNav() {
  const pathname = usePathname() ?? "/";
  const selected: MeyElement = seatForPath(pathname);

  return (
    <MeyAxialNav
      element="earth"
      origin="sun"
      value={selected}
      label="MeyFoundry"
      labels={{
        sun: SEATS.sun.label,
        fire: SEATS.fire.label,
        air: SEATS.air.label,
        water: SEATS.water.label,
        earth: SEATS.earth.label,
        sky: SEATS.sky.label,
        abyss: SEATS.abyss.label,
      }}
      hrefs={{ sun: SEATS.sun.href, earth: SEATS.earth.href }}
      isActive={(href) => isSeatActive(pathname, href)}
      LinkComponent={FoundryNavLink}
    />
  );
}
