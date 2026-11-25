import type { Metadata } from "next";
import DirectionPage from "@/components/DirectionPage";

export const metadata: Metadata = { title: "Meditation — MeyGOD" };

export default function MeditationPage() {
  return <DirectionPage directionId="air" />;
}
