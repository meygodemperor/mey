import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { CouncilCalendarPage as CouncilCalendarPageImpl } from "@/components/seats/Council";

export const metadata: Metadata = { title: "CouncilCalendar" };

export default function CouncilCalendarPage() {
  return (
    <>
      <SeatTabs seat="council" />
      <CouncilCalendarPageImpl />
    </>
  );
}
