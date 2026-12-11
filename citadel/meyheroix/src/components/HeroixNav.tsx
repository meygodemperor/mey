"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";

/**
 * The MeyHeroix nav — the actual axial navbar (MeyAvatar pattern), using
 * ALL of its eyes: the kit's full seven-eye sun row, no subset seating.
 * Every eye carries a real destination; the current page's eye is
 * enthroned centre with its bottom tag plate, flanks show plain text.
 * If the row needs destinations, the app grows pages — /heroes exists
 * because the earth seat demanded one.
 */
const HREFS: Partial<Record<MeyElement, string>> = {
  abyss: "/board",
  earth: "/heroes",
  fire: "/challenges",
  sun: "/feed",
  water: "/",
  air: "/alerts",
  sky: "/settings",
};

const LABELS: Partial<Record<MeyElement, string>> = {
  abyss: "Board",
  earth: "Heroes",
  fire: "Challenges",
  sun: "Heartbeat",
  water: "Discovery",
  air: "Alerts",
  sky: "Settings",
};

function elementForPath(pathname: string): MeyElement {
  if (pathname.startsWith("/board")) return "abyss";
  if (pathname.startsWith("/heroes")) return "earth";
  if (pathname.startsWith("/challenges")) return "fire";
  if (pathname.startsWith("/feed") || pathname.startsWith("/deed")) return "sun";
  if (pathname.startsWith("/alerts")) return "air";
  if (pathname.startsWith("/settings")) return "sky";
  return "water";
}

const AxialLink: ComponentType<MeyNavLinkProps> = function AxialLink(props) {
  return <Link {...props} />;
};

export default function HeroixNav() {
  const pathname = usePathname() ?? "/";
  return (
    <MeyAxialNav
      element="burst"
      origin="sun"
      value={elementForPath(pathname)}
      labels={LABELS}
      hrefs={HREFS}
      label="MeyHeroix"
      emblem
      isActive={(href) => (href === "/" ? pathname === "/" : pathname.startsWith(href))}
      LinkComponent={AxialLink}
    />
  );
}
