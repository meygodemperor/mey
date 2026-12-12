import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { SyndicateGraphPage as SyndicateGraphPageImpl } from "@/components/seats/Syndicate";

export const metadata: Metadata = { title: "SyndicateGraph" };

export default function SyndicateGraphPage() {
  return (
    <>
      <SeatTabs seat="syndicate" />
      <SyndicateGraphPageImpl />
    </>
  );
}
