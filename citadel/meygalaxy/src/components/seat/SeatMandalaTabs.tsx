/**
 * SeatMandalaTabs — MeyMandalaTabs under the seat routing rule: expanded
 * tabs always live on their own page, and picking an eye always navigates.
 * `selectorHref` is the dashboard, where the lightning mandala opens with
 * the tree eye seated lower-right; everywhere else only the minimized
 * card renders, and tapping it routes back to the selector. Adapted from
 * the MeyAvatar seat pattern.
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
      {!isSelectorPage ? <div aria-hidden="true" className="seat-tabs-spacer" /> : null}
      <MeyMandalaTabs
        origin="lightning"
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

/** The six mandala seats (Settings rides the axial eye row only). */
export const GALAXY_SEAT_TABS: SeatMandalaTabDef[] = [
  { value: "galaxy", element: "tree", label: "Galaxy", href: "/dashboard" },
  { value: "worlds", element: "abyss", label: "Worlds", href: "/worlds" },
  { value: "probes", element: "cross", label: "Probes", href: "/probes" },
  { value: "simulate", element: "wheel", label: "Simulate", href: "/simulate" },
  { value: "missions", element: "lightning", label: "Missions", href: "/missions" },
  { value: "research", element: "shadow", label: "Research", href: "/research" },
];

export function GalaxySeatMandalaTabs() {
  return (
    <SeatMandalaTabs label="MeyGalaxy seats" tabs={GALAXY_SEAT_TABS} selectorHref="/dashboard" />
  );
}
