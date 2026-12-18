import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { HeroPowersPage as HeroPowersPageImpl } from "@/components/seats/Hero";

export const metadata: Metadata = { title: "HeroPowers" };

export default function HeroPowersPage() {
  return (
    <>
      <SeatTabs seat="hero" />
      <HeroPowersPageImpl />
    </>
  );
}
