import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Academy", description: "The Academy — write the power menu and set the one points pool." };

export default function AcademyPage() {
  return (
    <>
      <SeatTabs seat="academy" />
      <SeatRoot seat="academy" />
    </>
  );
}
