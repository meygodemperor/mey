"use client";

/**
 * SeatMandalaTabs — the TEMPLATE seat pattern: MeyMandalaTabs under the
 * seat routing rule (expanded tabs live on their own page; picks always
 * navigate). Adapt the tabs/selectorHref for the app; exporting apps
 * copy this file into `src/components/seat/`.
 *
 * Flow clearance is kit-owned: pass `flowSpacer` and DO NOT hand-roll a
 * spacer div or a `.seat-tabs-spacer` CSS rule in the app. The kit
 * spacer reserves the fixed card's height in flow (mobile: card height
 * only; desktop: card height + axial top height) and the full viewport
 * on the selector page (open stage) — see
 * --mey-mandala-tabs-flow-spacer/-sm/-stage in meymatrix/ui's
 * mey-mandala-tabs.css. Apps that grew their own spacer rule migrate
 * by deleting it and passing `flowSpacer` here.
 */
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
  /** The selector page (mandala opens here); every other tab is a seat. */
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
    <MeyMandalaTabs
      origin="sun"
      label={label}
      tabs={tabs}
      value={value}
      open={isSelectorPage}
      fixed
      showCard={!isSelectorPage}
      flowSpacer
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
    />
  );
}
