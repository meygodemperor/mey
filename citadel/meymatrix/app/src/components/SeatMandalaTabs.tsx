/**
 * SeatMandalaTabs — MeyMandalaTabs under the seat routing rule:
 * expanded tabs always live on their own page, and picking an eye
 * always navigates. `selectorHref` is that page (the seat's root
 * route, showing the lightning mandala); everywhere else this
 * renders only the minimized card pinned below the axial nav, and
 * tapping it routes to the selector page. Escape on the selector
 * page acts as Back. Modelled on MeyAvatar's seat tabs; the pinning
 * itself is the kit's `fixed` behaviour for controlled usage.
 */
"use client";

import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MeyMandalaTabs, type MeyMandalaTab } from "@meymatrix/ui";

export interface SeatMandalaTabDef extends MeyMandalaTab {
  /** The tab's own page — the sub-route a pick navigates to. */
  href: string;
}

export interface SeatMandalaTabsProps {
  /** Accessible name for the selector (e.g. "Programme shelves"). */
  label: string;
  /** The minimal tab set riding the lightning axial. */
  tabs: SeatMandalaTabDef[];
  /** The selector page — the seat root route where the mandala opens. */
  selectorHref: string;
}

export default function SeatMandalaTabs({ label, tabs, selectorHref }: SeatMandalaTabsProps) {
  const router = useRouter();
  const pathname = usePathname() ?? selectorHref;
  const isSelectorPage = pathname === selectorHref;
  const matched = tabs.find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`));
  const value = matched?.value ?? tabs[0]?.value ?? "";
  const pickedRef = useRef(false);

  return (
    <>
      {/* Flow slot for the fixed card (skipped on the selector page,
          where the card is hidden and the mandala owns the screen). */}
      {!isSelectorPage ? <div aria-hidden="true" className="seat-tabs-spacer" /> : null}
      <MeyMandalaTabs
        origin="lightning"
        label={label}
        tabs={tabs}
        value={value}
        open={isSelectorPage}
        showCard={!isSelectorPage}
        onValueChange={(next) => {
          pickedRef.current = true;
          const tab = tabs.find((t) => t.value === next);
          if (tab && tab.href !== pathname) router.push(tab.href);
        }}
        onOpenChange={(nextOpen, reason) => {
          if (isSelectorPage) {
            if (nextOpen) return;
            if (pickedRef.current || reason === "pick") {
              pickedRef.current = false;
              return;
            }
            router.back();
            return;
          }
          if (nextOpen) router.push(selectorHref);
        }}
      />
    </>
  );
}
