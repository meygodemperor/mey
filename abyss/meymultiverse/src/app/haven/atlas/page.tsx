import type { Metadata } from "next";
import SeatTabs from "@/components/seat/SeatTabs";
import { HavenAtlasPage as HavenAtlasPageImpl } from "@/components/seats/Haven";

export const metadata: Metadata = { title: "HavenAtlas" };

export default function HavenAtlasPage() {
  return (
    <>
      <SeatTabs seat="haven" />
      <HavenAtlasPageImpl />
    </>
  );
}
