import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import QuestsStage from "@/components/quests/QuestsStage";

export const metadata: Metadata = {
  title: "Quests",
  description: "Quests — the water seat of MeyAvatar.",
  alternates: { canonical: "/quests" },
  robots: { index: false, follow: true },
};

/** The water seat — the day's work as expandable quest cards. */
export default function QuestsPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <Suspense>
        <QuestsStage />
      </Suspense>
      <MeyFABSection
        element="sun"
        items={[{ id: "forge", label: "Forge quest", icon: "plus", color: "water", href: "/quests/forge" }]}
      />
    </>
  );
}
