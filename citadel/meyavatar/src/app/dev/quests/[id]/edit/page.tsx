import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import QuestEditStage from "@/components/quests/QuestEditStage";

export const metadata: Metadata = {
  title: "Dev — Edit quest",
  description: "Edit a quest — isolated dev prototype.",
  alternates: { canonical: "/dev/quests" },
  robots: { index: false, follow: false },
};

/** The dev edit desk — the forge form loaded with the quest's work. */
export default async function DevEditQuestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <QuestEditStage id={id} />
        </div>
      </section>
    </>
  );
}
