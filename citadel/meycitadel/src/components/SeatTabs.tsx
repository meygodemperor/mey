"use client";

/**
 * SeatTabs — the MeyMandalaTabs seat ritual: the seven seats as a
 * mandala you open and pick from; picking an eye routes to that seat.
 * On seat pages it rides as the minimized card; on /dashboard (the
 * selector page) it opens expanded with AIR selected — the brand eye
 * enthroned as the resting pick.
 *
 * Flow clearance is kit-owned: the selector path passes `flowSpacer`
 * (the stage variant reserves the open stage's full viewport in flow —
 * see --mey-mandala-tabs-flow-spacer-stage in mey-mandala-tabs.css), so
 * /dashboard needs no hand-rolled spacer height. Seat pages pass no
 * spacer: their closed card renders inline (not fixed), so it already
 * occupies flow height and a spacer would double-reserve it.
 */
import { usePathname, useRouter } from "next/navigation";
import { MeyMandalaTabs, type MeyMandalaTab } from "@meymatrix/ui";
import { SEATS, type SeatElement } from "@/lib/site";

const TABS: MeyMandalaTab[] = (Object.entries(SEATS) as Array<[SeatElement, (typeof SEATS)[SeatElement]]>).map(
  ([element, seat]) => ({
    value: seat.href,
    element,
    label: seat.label,
  }),
);

export default function SeatTabs({ selector = false }: { selector?: boolean }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const current =
    TABS.find((t) => pathname === t.value || pathname.startsWith(`${t.value}/`))?.value ??
    SEATS.air.href;

  return (
    <MeyMandalaTabs
      origin="sun"
      tabs={TABS}
      value={current}
      label="MeyCitadel seats — pick a direction"
      showArrows
      showCard={!selector}
      defaultOpen={selector}
      flowSpacer={selector}
      onValueChange={(href) => router.push(href)}
      onPick={(tab) => router.push(tab.value)}
    />
  );
}
