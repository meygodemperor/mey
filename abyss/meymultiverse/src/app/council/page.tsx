import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Council", description: "The Council — your calendar, the timeline, and the checker that only reports." };

export default function CouncilPage() {
  return (
    <>
      <SeatTabs seat="council" />
      <SeatRoot seat="council" />
    </>
  );
}
