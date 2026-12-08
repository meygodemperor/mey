import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import QuestsStage from "@/components/quests/QuestsStage";

export const metadata: Metadata = {
  title: "Dev — Quests",
  description: "Quests bench — isolated dev prototype.",
  alternates: { canonical: "/dev/quests" },
  robots: { index: false, follow: false },
};

/** The dev quests bench — the day's work as expandable quest cards. */
export default function DevQuestsPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <Suspense>
        <QuestsStage />
      </Suspense>
      <MeyFABSection
        element="sun"
        items={[{ id: "forge", label: "Forge quest", icon: "plus", color: "water", href: "/dev/quests/forge" }]}
      />
    </>
  );
}
