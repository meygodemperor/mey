import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import QuestForm from "@/components/quests/QuestForm";

export const metadata: Metadata = {
  title: "Forge a Quest",
  description: "Forge a quest — the water seat of MeyAvatar.",
  alternates: { canonical: "/quests/forge" },
  robots: { index: false, follow: true },
};

/** The forge — new quests are built here, then land in the backlog. */
export default function ForgeQuestPage() {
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
