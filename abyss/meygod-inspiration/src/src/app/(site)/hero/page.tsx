import type { Metadata } from "next";
import DirectionPage from "@/components/DirectionPage";

export const metadata: Metadata = { title: "Hero — MeyGOD" };

export default function HeroPage() {
  return <DirectionPage directionId="sun" />;
}
