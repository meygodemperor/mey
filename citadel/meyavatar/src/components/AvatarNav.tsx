"use client";

import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SEATS } from "@/lib/site";

/** The AI page — opened by tapping the enthroned sun again on `/transcend`. */
const AI_HREF = "/ai";

/**
 * Nav link wrapper: every item is a plain `next/link`, except the sun
 * while the Transcend board itself is open — a second tap there is the
 * gesture that opens the AI page instead of re-navigating to the same seat.
 */
function AvatarNavLink(props: MeyNavLinkProps) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const isSunSecondTap = props.href === SEATS.sun.href && pathname === SEATS.sun.href;
  return (
    <Link
      {...props}
      onClick={(event) => {
        props.onClick?.();
        if (isSunSecondTap && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          router.push(AI_HREF);
        }
      }}
    />
  );
}

/** Seat href → enthroned element. Off-seat paths leave it undefined (sun). */
const SEAT_ELEMENT: Record<string, MeyElement> = {
  [SEATS.sun.href]: "sun",
  [SEATS.sky.href]: "sky",
  [SEATS.abyss.href]: "abyss",
  [SEATS.earth.href]: "earth",
  [SEATS.water.href]: "water",
  [SEATS.air.href]: "air",
};

/**
 * The Avatar rail — the axial navbar, sun origin. Seven eyes in a row with
 * the sun enthroned at the centre. The five named seats link onward, so the
 * festival and its pages are reached from the landing page, never from the bar.
 */
export default function AvatarNav() {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const selected = Object.entries(SEAT_ELEMENT).find(
    ([href]) => pathname === href || pathname.startsWith(`${href}/`),
  )?.[1];

  return (
    <MeyAxialNav
      element="sun"
      origin="sun"
      value={selected}
      label="MeyAvatar"
      labels={{ sun: SEATS.sun.label, sky: SEATS.sky.label, abyss: SEATS.abyss.label, earth: SEATS.earth.label, water: SEATS.water.label, air: SEATS.air.label, fire: "Survey" }}
      hrefs={{ sun: SEATS.sun.href, sky: SEATS.sky.href, abyss: SEATS.abyss.href, earth: SEATS.earth.href, water: SEATS.water.href, air: SEATS.air.href }}
      isActive={isActive}
      LinkComponent={AvatarNavLink}
    />
  );
}
