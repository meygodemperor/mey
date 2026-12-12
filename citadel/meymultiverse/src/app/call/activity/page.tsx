import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { CallActivityPage as CallActivityPageImpl } from "@/components/seats/Call";

export const metadata: Metadata = { title: "CallActivity" };

export default function CallActivityPage() {
  return (
    <>
      <SeatTabs seat="call" />
      <CallActivityPageImpl />
    </>
  );
}
