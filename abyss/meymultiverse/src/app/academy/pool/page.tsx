import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { AcademyPoolPage as AcademyPoolPageImpl } from "@/components/seats/Academy";

export const metadata: Metadata = { title: "AcademyPool" };

export default function AcademyPoolPage() {
  return (
    <>
      <SeatTabs seat="academy" />
      <AcademyPoolPageImpl />
    </>
  );
}
