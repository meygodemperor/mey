import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { AcademyMenuPage as AcademyMenuPageImpl } from "@/components/seats/Academy";

export const metadata: Metadata = { title: "AcademyMenu" };

export default function AcademyMenuPage() {
  return (
    <>
      <SeatTabs seat="academy" />
      <AcademyMenuPageImpl />
    </>
  );
}
