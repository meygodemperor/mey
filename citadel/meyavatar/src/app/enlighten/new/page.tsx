import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import JournalNewStage from "@/components/enlighten/JournalNewStage";

export const metadata: Metadata = {
  title: "New entry",
  description: "Write a journal entry — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten/new" },
  robots: { index: false, follow: true },
};

/** A blank desk — saving lands on the new entry. */
export default function NewJournalEntryPage() {
  return (
    <>
      <MeyPageChrome />
      <JournalNewStage />
    </>
  );
}
