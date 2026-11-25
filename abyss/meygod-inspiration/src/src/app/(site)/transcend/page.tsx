import type { Metadata } from "next";
import DirectionPage from "@/components/DirectionPage";

export const metadata: Metadata = { title: "Transcend — MeyGOD" };

export default function TranscendPage() {
  return <DirectionPage directionId="sky" />;
}
