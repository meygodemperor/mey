import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import JournalEntryStage from "@/components/enlighten/JournalEntryStage";

export const metadata: Metadata = {
  title: "Entry",
  description: "A journal entry — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten/journal" },
  robots: { index: false, follow: true },
};

/** One journal entry — eye, title, date, read-only body. */
export default async function JournalEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <MeyPageChrome />
      <JournalEntryStage id={id} />
    </>
  );
}
