import type { Metadata } from "next";
import { AboutSection } from "@/components/landing/AboutSection";
import { GamingPCSection } from "@/components/landing/GamingPCSection";

export const metadata: Metadata = {
  title: "The Awakening",
  description:
    "The founder's own word behind MeyGateway — and the separate personal ask that keeps the gate open.",
  alternates: { canonical: "/about" },
};

/** The Awakening — the claim in the founder's voice, plus the personal ask. */
export default function AboutPage() {
  return (
    <>
      <AboutSection />
      <GamingPCSection />
    </>
  );
}
