import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import CitadelStage from "@/components/citadel/CitadelStage";

export const metadata: Metadata = {
  title: "Citadel",
  description: "Citadel — the board's history, the air seat of MeyAvatar.",
  alternates: { canonical: "/citadel" },
  robots: { index: false, follow: true },
};

/** The air seat — the board's last 111 days as a heatmap and day cards. */
export default function CitadelPage() {
  return (
    <>
      <MeyPageChrome />
      <CitadelStage />
    </>
  );
}
