"use client";

import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_HREFS, NAV_LABELS, NAV_ORDER, isSeatActive, seatForPath } from "@/lib/site";

/** Plain next/link passthrough for the axial bar's link contract. */
function VanguardNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

/**
 * VanguardNav — the action navbar, MeyAvatar's look: seven eyes,
 * display only. The centre item carries the bottom tag plate under
 * its eye; flanks show plain text below theirs. The abyss sword
 * enthrones at centre on home, /sword and the founding documents;
 * each direction page enthrones its own eye. All seven eyes present,
 * always — the row is never subset.
 */
export default function VanguardNav() {
  const pathname = usePathname() ?? "/";
  const seat = seatForPath(pathname);
  const isActive = (href: string) => isSeatActive(href, pathname);

  return (
    <MeyAxialNav
      element="abyss"
      origin="sun"
      order={NAV_ORDER}
      value={seat.element}
      label="MeyVanguard — seven directions"
      labels={NAV_LABELS}
      hrefs={NAV_HREFS}
      isActive={isActive}
      LinkComponent={VanguardNavLink}
    />
  );
}
