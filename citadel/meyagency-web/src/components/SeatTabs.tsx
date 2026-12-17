"use client";

/**
 * SeatTabs — the MeyMandalaTabs seat ritual: the seven seats as a
 * mandala the player opens and picks from. Picking an eye routes to
 * that seat. Mounted at the crown of the HQ/water/worlds pages so seat
 * changes read as a ritual gesture, not a menu click.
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

export default function SeatTabs() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const current =
    TABS.find((t) => pathname === t.value || pathname.startsWith(`${t.value}/`))?.value ?? "/";

  return (
    <MeyMandalaTabs
      origin="sun"
      tabs={TABS}
      value={current}
      label="MeyAgency seats — pick a direction"
      showArrows
      onValueChange={(href) => router.push(href)}
      onPick={(tab) => router.push(tab.value)}
    />
  );
}
