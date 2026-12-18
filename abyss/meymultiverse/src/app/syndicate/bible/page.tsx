import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { SyndicateBiblePage as SyndicateBiblePageImpl } from "@/components/seats/Syndicate";

export const metadata: Metadata = { title: "SyndicateBible" };

export default function SyndicateBiblePage() {
  return (
    <>
      <SeatTabs seat="syndicate" />
      <SyndicateBiblePageImpl />
    </>
  );
}
