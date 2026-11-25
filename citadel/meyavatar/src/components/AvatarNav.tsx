"use client";

import { useEffect, useState } from "react";
import { MeyAxialNav, type MeyAxialOrigin, type MeyElement } from "@meymatrix/ui";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SEATS } from "@/lib/site";

/** Seat href → enthroned element. Off-seat paths leave it undefined (sun). */
const SUN_SEAT_ELEMENT: Record<string, MeyElement> = {
  [SEATS.sun.href]: "sun",
  [SEATS.sky.href]: "sky",
  [SEATS.abyss.href]: "abyss",
  [SEATS.earth.href]: "earth",
  [SEATS.water.href]: "water",
  [SEATS.air.href]: "air",
};

/** The shadow seat — the only lightning-origin page built so far. */
const CARDS_HREF = "/cards";

/** Seat href → enthroned element for the lightning origin. */
const LIGHTNING_SEAT_ELEMENT: Record<string, MeyElement> = {
  [SEATS.sky.href]: "sky",
  [SEATS.abyss.href]: "abyss",
  [CARDS_HREF]: "shadow",
};

function originForPath(pathname: string): MeyAxialOrigin {
  return pathname === CARDS_HREF || pathname.startsWith(`${CARDS_HREF}/`)
    ? "lightning"
    : "sun";
}

/**
 * The Avatar rail — the axial navbar. Holding the enthroned eye flips the
 * origin (sun ↔ lightning); the only lightning seat with a page so far is
 * shadow (`/cards`), the rest stay select-only.
 */
export default function AvatarNav() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  // The origin derives from the URL (lightning only owns /cards so far);
  // a hold-toggle to lightning is a local override until the next navigate.
  const [origin, setOrigin] = useState<MeyAxialOrigin>(() => originForPath(pathname));
  useEffect(() => {
    setOrigin(originForPath(pathname));
  }, [pathname]);

  const seatElements = origin === "sun" ? SUN_SEAT_ELEMENT : LIGHTNING_SEAT_ELEMENT;
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const selected = Object.entries(seatElements).find(
    ([href]) => pathname === href || pathname.startsWith(`${href}/`),
  )?.[1];

  function handleOriginChange(next: MeyAxialOrigin) {
    setOrigin(next);
    // Sun opens on its origin page; lightning has no page yet — re-seat in
    // place and let the user tap shadow for /cards.
    if (next === "sun") router.push(SEATS.sun.href);
  }

  return (
    <MeyAxialNav
      element="sun"
      origin={origin}
      onOriginChange={handleOriginChange}
      centerHoldToToggleOrigin
      value={selected}
      label="MeyAvatar"
      labels={
        origin === "sun"
          ? { sun: SEATS.sun.label, sky: SEATS.sky.label, abyss: SEATS.abyss.label, earth: SEATS.earth.label, water: SEATS.water.label, air: SEATS.air.label }
          : { sky: SEATS.sky.label, abyss: SEATS.abyss.label, shadow: "Cards" }
      }
      hrefs={
        origin === "sun"
          ? { sun: SEATS.sun.href, sky: SEATS.sky.href, abyss: SEATS.abyss.href, earth: SEATS.earth.href, water: SEATS.water.href, air: SEATS.air.href }
          : { sky: SEATS.sky.href, abyss: SEATS.abyss.href, shadow: CARDS_HREF }
      }
      isActive={isActive}
      LinkComponent={Link}
    />
  );
}
