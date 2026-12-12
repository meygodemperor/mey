import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import JournalEditStage from "@/components/enlighten/JournalEditStage";

export const metadata: Metadata = {
  title: "Edit entry",
  description: "Edit a journal entry — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten/journal" },
  robots: { index: false, follow: true },
};

/** The edit desk — loads the entry, then the shared compose component. */
export default async function EditJournalEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <MeyPageChrome />
      <JournalEditStage id={id} />
    </>
  );
}
