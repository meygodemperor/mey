"use client";

import { MeyFooter, type MeyFooterLink } from "@meygod/core";
import { MeyVanguardEye, MeyWordmark } from "@meyvanguard/core";

const LINKS: MeyFooterLink[] = [
  { label: "Home", href: "/" },
  { label: "Constitution", href: "/constitution" },
  { label: "Roadmap", href: "/roadmap" },
  { label: "Customize", href: "/customize" },
];

/**
 * MeyVanguardFooter — the MeyVanguard instance of the standard `MeyFooter`.
 * One place for the movement's creed, links and legal line, reused by every
 * page so the footer never drifts.
 */
export default function MeyVanguardFooter() {
  return (
    <MeyFooter
      brand="vanguard"
      mark={
        <span className="flex items-center gap-2.5">
          <span className="block w-7">
            <MeyVanguardEye fluid motion="off" glow={false} />
          </span>
          <MeyWordmark className="text-lg" glow="logo" />
        </span>
      }
      creed="Awaken. Overcome. Transcend."
      links={LINKS}
      legal="© 2026 MeyVanguard — a frontend prototype. Bellville · Cape Town · 4 November 2026."
    />
  );
}
