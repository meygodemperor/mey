import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { HeroSheetPage as HeroSheetPageImpl } from "@/components/seats/Hero";

export const metadata: Metadata = { title: "Heroes" };

export default function HeroesPage() {
  return (
    <>
      <SeatTabs seat="hero" />
      <HeroSheetPageImpl />
    </>
  );
}
