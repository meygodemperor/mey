"use client";

/**
 * LabMandalaTabs — MeyMandalaTabs under the seat routing rule (the
 * MeyAvatar SeatMandalaTabs pattern): expanded tabs always live on
 * their own page, and picking an eye always navigates.
 *
 * Origin is the lightning axial, whose seating includes the wheel
 * eye — the Laboratory tab seats on wheel, so the minimized card on
 * every seat page shows the wheel enthroned by default and the
 * dashboard (selector page) opens the full mandala with wheel
 * selected. `selectorHref` is that page (/dashboard).
 */
import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MeyMandalaTabs, type MeyMandalaTab } from "@meymatrix/ui";

export const LAB_TABS: Array<MeyMandalaTab & { href: string }> = [
  { value: "laboratory", element: "wheel", label: "Laboratory", href: "/dashboard" },
  { value: "experiments", element: "lightning", label: "Experiments", href: "/experiments" },
  { value: "evaluations", element: "shadow", label: "Evaluations", href: "/evals" },
  { value: "journal", element: "tree", label: "Journal", href: "/journal" },
  { value: "charter", element: "sky", label: "Charter", href: "/charter" },
  { value: "graph", element: "cross", label: "Graph", href: "/graph" },
  { value: "findings", element: "abyss", label: "Findings", href: "/findings" },
];

export default function LabMandalaTabs() {
  const router = useRouter();
  const pathname = usePathname() ?? "/dashboard";
  const selectorHref = "/dashboard";
  const isSelectorPage = pathname === selectorHref;
  const matched = LAB_TABS.find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`));
  const value = matched?.value ?? "laboratory";
  const pickedRef = useRef(false);

  return (
    <>
      {/* Flow slot for the fixed card (skipped on the selector page,
          where the card is hidden and the mandala owns the screen). */}
      {!isSelectorPage ? (
        <div aria-hidden="true" style={{ height: "calc(var(--mey-mandala-tabs-card-height, 5.75rem) + 1.5rem)" }} />
      ) : null}
      <MeyMandalaTabs
        origin="lightning"
        label="MeySingularity lab seats — pick a bench"
        tabs={LAB_TABS}
        value={value}
        open={isSelectorPage}
        showCard={!isSelectorPage}
        onValueChange={(next) => {
          pickedRef.current = true;
          const tab = LAB_TABS.find((t) => t.value === next);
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
    </>
  );
}
