import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Hero", description: "The Hero studio — plot a hero, buy ranks from your own power menu." };

export default function HeroPage() {
  return (
    <>
      <SeatTabs seat="hero" />
      <SeatRoot seat="hero" />
    </>
  );
}
