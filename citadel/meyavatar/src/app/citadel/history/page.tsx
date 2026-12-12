import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import CitadelStage from "@/components/citadel/CitadelStage";

export const metadata: Metadata = {
  title: "History",
  description: "History — the board's last days, the air seat of MeyAvatar.",
  alternates: { canonical: "/citadel/history" },
  robots: { index: false, follow: true },
};

/** What was originally on /citadel — the board's history, behind its tab. */
export default function CitadelHistoryPage() {
  return (
    <>
      <MeyPageChrome />
      <CitadelStage />
    </>
  );
}
