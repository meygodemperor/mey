"use client";

/**
 * LabMandalaTabs — MeyMandalaTabs under the seat routing rule (the
 * MeyAvatar SeatMandalaTabs pattern): expanded tabs always live on
 * their own page, and picking an eye always navigates.
 *
 * Origin is the lightning axial, whose seating includes the wheel
 * eye — the Laboratory tab seats on wheel, so the minimized card on
 * every seat page shows the Laboratory (wheel) card enthroned by
 * default. On the dashboard (selector page) the mandala is
 * uncontrolled inline: its card sits above the instruments and a
 * pick routes to that bench.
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

  // Selector page (/dashboard): uncontrolled inline mandala — the card
  // sits in flow above the instruments; expanding opens the stage as an
  // overlay and a pick routes. (Controlled open=true would fix the
  // stage over the whole screen and bury the bench cards behind it.)
  if (isSelectorPage) {
    return (
      <div className="lab-mandala-inline">
        <MeyMandalaTabs
        origin="lightning"
        label="MeySingularity lab seats — pick a bench"
        tabs={LAB_TABS}
        value={value}
        onPick={(tab) => {
          const href = LAB_TABS.find((t) => t.value === tab.value)?.href;
          if (href && href !== pathname) router.push(href);
        }}
          onValueChange={(next) => {
            const tab = LAB_TABS.find((t) => t.value === next);
            if (tab && tab.href !== pathname) router.push(tab.href);
          }}
        />
      </div>
    );
  }

  return (
    <>
      {/* Flow slot for the fixed card. */}
      <div aria-hidden="true" style={{ height: "calc(var(--mey-mandala-tabs-card-height, 5.75rem) + 1.5rem)" }} />
      <MeyMandalaTabs
        origin="lightning"
        label="MeySingularity lab seats — pick a bench"
        tabs={LAB_TABS}
        value={value}
        open={false}
        showCard
        onValueChange={(next) => {
          pickedRef.current = true;
          const tab = LAB_TABS.find((t) => t.value === next);
          if (tab && tab.href !== pathname) router.push(tab.href);
        }}
        onOpenChange={(nextOpen) => {
          if (nextOpen) router.push(selectorHref);
        }}
      />
    </>
  );
}
