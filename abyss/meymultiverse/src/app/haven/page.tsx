import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Haven", description: "The Haven seat — planes you name and places pinned to them." };

export default function HavenPage() {
  return (
    <>
      <SeatTabs seat="haven" />
      <SeatRoot seat="haven" />
    </>
  );
}
