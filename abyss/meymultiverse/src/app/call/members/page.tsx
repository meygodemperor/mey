import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { CallMembersPage as CallMembersPageImpl } from "@/components/seats/Call";

export const metadata: Metadata = { title: "CallMembers" };

export default function CallMembersPage() {
  return (
    <>
      <SeatTabs seat="call" />
      <CallMembersPageImpl />
    </>
  );
}
