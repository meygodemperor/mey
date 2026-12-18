import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Sword", description: "The Sword seat — orbital cards, issues and bible bundles." };

export default function SwordPage() {
  return (
    <>
      <SeatTabs seat="sword" />
      <SeatRoot seat="sword" />
    </>
  );
}
