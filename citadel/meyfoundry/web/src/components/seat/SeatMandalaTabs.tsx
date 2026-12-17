/**
 * SeatMandalaTabs — MeyMandalaTabs under the seat routing rule:
 * expanded tabs always live on their own page, and picking an eye
 * always navigates. (Adapted from the MeyAvatar seat component; the
 * kit mandala rides the sun axial, so origin stays "sun" here too —
 * the tabs themselves carry the factory's eyes.)
 *
 * `selectorHref` is that page (the seat's root route, showing the
 * expanded mandala). Everywhere else this renders only the minimized
 * card; tapping it routes to the selector page. Picking a tagged eye
 * routes to that tab's sub-page. Escape on the selector page acts
 * as Back.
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
  /** Accessible name for the selector (e.g. "Factory shelves"). */
  label: string;
  /** The minimal tab set riding the sun axial. */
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
  // A pick fires onValueChange (route) and then the close that follows it;
  // the close must not also navigate back.
  const pickedRef = useRef(false);

  return (
    <>
      {/* Flow slot for the fixed bar (skipped on the selector page,
          where the card is hidden and the mandala owns the screen). */}
      {!isSelectorPage ? <div aria-hidden="true" className="seat-tabs-spacer" /> : null}
      <MeyMandalaTabs
        origin="sun"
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
        onOpenChange={(nextOpen) => {
          if (isSelectorPage) {
            if (nextOpen) return;
            if (pickedRef.current) {
              pickedRef.current = false;
              return;
            }
            router.back();
            return;
          }
          if (nextOpen) router.push(selectorHref);
        }}
        className="seat-tabs-fixed"
      />
    </>
  );
}
