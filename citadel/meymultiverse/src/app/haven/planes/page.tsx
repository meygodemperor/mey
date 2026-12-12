import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { HavenPlanesPage as HavenPlanesPageImpl } from "@/components/seats/Haven";

export const metadata: Metadata = { title: "HavenPlanes" };

export default function HavenPlanesPage() {
  return (
    <>
      <SeatTabs seat="haven" />
      <HavenPlanesPageImpl />
    </>
  );
}
