import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Syndicate", description: "The Syndicate bible — every entry, graph and search in one spine." };

export default function SyndicatePage() {
  return (
    <>
      <SeatTabs seat="syndicate" />
      <SeatRoot seat="syndicate" />
    </>
  );
}
