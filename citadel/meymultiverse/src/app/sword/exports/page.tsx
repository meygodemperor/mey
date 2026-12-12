import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { SwordExportsPage as SwordExportsPageImpl } from "@/components/seats/Sword";

export const metadata: Metadata = { title: "SwordExports" };

export default function SwordExportsPage() {
  return (
    <>
      <SeatTabs seat="sword" />
      <SwordExportsPageImpl />
    </>
  );
}
