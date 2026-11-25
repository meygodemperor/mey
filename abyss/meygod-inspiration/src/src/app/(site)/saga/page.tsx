import type { Metadata } from "next";
import DirectionPage from "@/components/DirectionPage";

export const metadata: Metadata = { title: "Saga — MeyGOD" };

export default function SagaPage() {
  return <DirectionPage directionId="water" />;
}
