import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { CouncilCheckerPage as CouncilCheckerPageImpl } from "@/components/seats/Council";

export const metadata: Metadata = { title: "CouncilChecker" };

export default function CouncilCheckerPage() {
  return (
    <>
      <SeatTabs seat="council" />
      <CouncilCheckerPageImpl />
    </>
  );
}
