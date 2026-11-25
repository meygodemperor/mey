import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import QuestEditStage from "@/components/quests/QuestEditStage";

export const metadata: Metadata = {
  title: "Edit quest",
  description: "Edit a quest — the water seat of MeyAvatar.",
  alternates: { canonical: "/quests" },
  robots: { index: false, follow: true },
};

/** The edit desk — the forge form loaded with the quest's work. */
export default async function EditQuestPage({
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
