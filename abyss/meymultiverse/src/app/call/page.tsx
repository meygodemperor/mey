import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import SeatRoot from "@/components/seats/Root";

export const metadata: Metadata = { title: "Call", description: "The Call seat — members, invites and what changed lately." };

export default function CallPage() {
  return (
    <>
      <SeatTabs seat="call" />
      <SeatRoot seat="call" />
    </>
  );
}
