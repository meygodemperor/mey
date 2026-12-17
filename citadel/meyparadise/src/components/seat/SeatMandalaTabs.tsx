/**
 * SeatMandalaTabs — MeyMandalaTabs under the seat routing rule: expanded
 * tabs always live on their own page, and picking an eye always navigates.
 * `selectorHref` is that page (the seat's root route, showing the sun
 * mandala). Everywhere else this renders only the minimized card; tapping
 * it routes to the selector page. Picking a tagged eye routes to that
 * tab's sub-page. Escape on the selector page acts as Back.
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
  label: string;
  tabs: SeatMandalaTabDef[];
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
      {/* Flow slots for the fixed mandala: the minimized card reserves its
          height on seat pages; on the selector page the open stage owns
          the first viewport (its height is 100dvh below the clear-top),
          so content starts one screen down. */}
      {isSelectorPage ? (
        <div aria-hidden="true" className="seat-tabs-stage-spacer" />
      ) : (
        <div aria-hidden="true" className="seat-tabs-spacer" />
      )}
      <MeyMandalaTabs
        origin="sun"
        label={label}
        tabs={tabs}
        value={value}
        open={isSelectorPage}
        fixed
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
