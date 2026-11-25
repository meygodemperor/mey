import type { Metadata } from "next";
import DirectionPage from "@/components/DirectionPage";

export const metadata: Metadata = { title: "Challenge — MeyGOD" };

export default function ChallengePage() {
  return <DirectionPage directionId="fire" />;
}
