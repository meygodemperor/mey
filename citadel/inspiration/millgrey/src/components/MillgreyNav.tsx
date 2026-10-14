"use client";

import MillgreyMark from "./MillgreyMark";
import { MeyStdNav, type MeyEmblem } from "@meygod/core";
import { NAV_ITEMS } from "@/lib/content";

export default function MillgreyNav({ brand }: { brand?: MeyEmblem }) {
  return (
    <MeyStdNav
      brand={brand ?? "millgrey"}
      items={NAV_ITEMS}
      logo={
        <a href="#top" className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 md:flex-none" aria-label="MillGrey Woodworks home">
          <span className="shrink-0">
            <MillgreyMark size={36} />
          </span>
          <span className="truncate font-logo text-xs font-bold uppercase tracking-[0.14em] text-text sm:text-sm sm:tracking-[0.18em]">
            Millgrey Woodworks
          </span>
        </a>
      }
      rightSlot={
        <a
          href="#enquire"
          className="rounded-lg bg-text px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-90"
        >
          Get a Quote
        </a>
      }
    />
  );
}
