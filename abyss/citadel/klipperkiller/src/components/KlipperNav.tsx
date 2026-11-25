"use client";

import { MeyNav } from "@meymatrix/ui";
import KlipperEye from "./KlipperEye";
import KlipperWordmark from "./KlipperWordmark";
import { NAV_ITEMS } from "@/lib/content";

/** KlipperNav — the ordinary top nav (MeyNav), logo + links + Book CTA. */
export default function KlipperNav() {
  return (
    <MeyNav
      element="style"
      shape="slab"
      label="KlipperKiller"
      items={NAV_ITEMS}
      logo={
        <a href="#top" aria-label="KlipperKiller — home" className="flex items-center gap-2.5">
          <span className="block w-9 shrink-0 sm:w-10">
            <KlipperEye fluid />
          </span>
          <KlipperWordmark className="whitespace-nowrap text-lg sm:text-xl" />
        </a>
      }
      rightSlot={
        <a
          href="#services"
          className="rounded-lg bg-[var(--kk-red)] px-4 py-2 text-sm font-bold uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-90"
          style={{ fontFamily: "var(--nav-font)" }}
        >
          Book now
        </a>
      }
    />
  );
}
