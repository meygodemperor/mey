import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SkillsTabs from "@/components/skills/SkillsTabs";

export const metadata: Metadata = {
  title: "Skills",
  description: "Skills — the earth seat of MeyAvatar.",
  alternates: { canonical: "/evolve/skills" },
  robots: { index: false, follow: true },
};

/** The Skills mandala itself — picking a word routes to its slug page. */
export default function SkillsPage() {
  return (
    <>
      <MeyPageChrome />
      <SkillsTabs />
    </>
  );
}
