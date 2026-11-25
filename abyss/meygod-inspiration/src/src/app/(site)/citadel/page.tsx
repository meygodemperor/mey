import type { Metadata } from "next";
import DirectionPage from "@/components/DirectionPage";

export const metadata: Metadata = { title: "Citadel — MeyGOD" };

export default function CitadelPage() {
  return <DirectionPage directionId="abyss" />;
}
