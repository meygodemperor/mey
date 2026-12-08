import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import QuestForm from "@/components/quests/QuestForm";

export const metadata: Metadata = {
  title: "Dev — Forge a Quest",
  description: "Forge a quest — isolated dev prototype.",
  alternates: { canonical: "/dev/quests/forge" },
  robots: { index: false, follow: false },
};

/** The dev forge — new quests are built here, then land in the backlog. */
export default function DevForgeQuestPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <QuestForm />
        </div>
      </section>
    </>
  );
}
