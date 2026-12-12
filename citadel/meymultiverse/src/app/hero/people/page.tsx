import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { HeroPeoplePage as HeroPeoplePageImpl } from "@/components/seats/Hero";

export const metadata: Metadata = { title: "HeroPeople" };

export default function HeroPeoplePage() {
  return (
    <>
      <SeatTabs seat="hero" />
      <HeroPeoplePageImpl />
    </>
  );
}
