import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { SwordCardsPage as SwordCardsPageImpl } from "@/components/seats/Sword";

export const metadata: Metadata = { title: "SwordCards" };

export default function SwordCardsPage() {
  return (
    <>
      <SeatTabs seat="sword" />
      <SwordCardsPageImpl />
    </>
  );
}
