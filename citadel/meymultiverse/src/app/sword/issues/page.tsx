import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { SwordIssuesPage as SwordIssuesPageImpl } from "@/components/seats/Sword";

export const metadata: Metadata = { title: "SwordIssues" };

export default function SwordIssuesPage() {
  return (
    <>
      <SeatTabs seat="sword" />
      <SwordIssuesPageImpl />
    </>
  );
}
