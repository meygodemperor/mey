import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { CouncilTimelinePage as CouncilTimelinePageImpl } from "@/components/seats/Council";

export const metadata: Metadata = { title: "CouncilTimeline" };

export default function CouncilTimelinePage() {
  return (
    <>
      <SeatTabs seat="council" />
      <CouncilTimelinePageImpl />
    </>
  );
}
