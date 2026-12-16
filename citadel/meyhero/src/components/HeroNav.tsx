"use client";

/**
 * HeroNav — the kit MeyAxialNav at its defaults (just the eyes; desktop
 * top bar, mobile bottom dock). Water is enthroned at center via an
 * explicit order row; each eye anchors to its section of the one-pager.
 */
import Link from "next/link";
import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui";
import type { MeyElement } from "@meymatrix/ui";

function HeroNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

const HREFS: Partial<Record<MeyElement, string>> = {
  sun: "#top",
  fire: "#how",
  air: "#deeds",
  water: "#leaderboard",
  earth: "#paths",
  sky: "#faq",
  abyss: "#waitlist",
};

const LABELS: Partial<Record<MeyElement, string>> = {
  sun: "Start",
  fire: "How Points",
  air: "Deeds",
  water: "Leaderboard",
  earth: "Paths",
  sky: "FAQ",
  abyss: "Join",
};

export function HeroNav() {
  return (
    <MeyAxialNav
      element="water"
      order={["abyss", "earth", "fire", "water", "sun", "air", "sky"]}
      value="water"
      label="MeyHero — seven directions"
      labels={LABELS}
      hrefs={HREFS}
      LinkComponent={HeroNavLink}
    />
  );
}
