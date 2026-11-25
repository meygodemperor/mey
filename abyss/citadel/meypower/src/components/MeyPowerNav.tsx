"use client";

import { usePathname } from "next/navigation";
import { MeyButton, MeyEye, MeyNav, MeyWordmark } from "@meymatrix/ui";
import { NAV_ITEMS } from "@/lib/content";

/** MeyPowerNav — the ordinary nav in the MeyPower voice (ink bar, accent CTA). */
export default function MeyPowerNav() {
  const pathname = usePathname();
  const activeHref = pathname === "/adults" ? "/adults" : pathname === "/book" ? "/book" : undefined;

  return (
    <MeyNav
      element="lightning"
      shape="bar"
      label="MeyPower Academy"
      items={NAV_ITEMS}
      activeHref={activeHref}
      logo={
        <a href="/" aria-label="MeyPower Academy — home" className="flex items-center gap-2.5">
          <span className="block w-7 shrink-0">
            <MeyEye element="lightning" crop fluid emblem label="MeyPower bolt and eye" />
          </span>
          <MeyWordmark element="lightning" mode="dark" className="text-lg sm:text-xl" />
        </a>
      }
      rightSlot={
        <MeyButton element="lightning" href="/book" size="sm">
          Book a Hero&apos;s Call
        </MeyButton>
      }
    />
  );
}
