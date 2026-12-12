import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { SyndicateSearchPage as SyndicateSearchPageImpl } from "@/components/seats/Syndicate";

export const metadata: Metadata = { title: "SyndicateSearch" };

export default function SyndicateSearchPage() {
  return (
    <>
      <SeatTabs seat="syndicate" />
      <SyndicateSearchPageImpl />
    </>
  );
}
